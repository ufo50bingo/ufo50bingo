"use server";

import { UFOPasta } from "../generator/ufoGenerator";
import { storePasta } from "../pastaStorage";

import findGoal from "../findGoal";
import getSql from "../getSql";
import getAllSubcategories from "./getAllSubcategories";
import getNonGeneralCategories from "./getNonGeneralCategories";
import { METADATA, Variant } from "../pastas/metadata";
import { hashJson } from "../hashJson";
import getAllCastOptions from "./getAllCastOptions";
import getGameList from "../room/[id]/common/getGameList";
import { revalidatePath } from "next/cache";
import getUserIdNullable from "../getUserIdNullable";
import { LeagueGameWithoutId } from "../fetchFeed";
import { BingosyncColor } from "../color";

export type InitialMember = {
  userId: number;
  color: null | BingosyncColor;
};

interface CommonMatchProps {
  roomName: string;
  password: null | string;
  leagueInfo: LeagueGameWithoutId | null;
  isPublic: boolean;
  variant: Variant;
  isCustom: boolean;
  isDraft: boolean;
  isLockout: boolean;
  rows: number;
  cols: number;
  layers: number;
  layerRevealSeconds: number;
  initialDuration: number;
  initialMembers?: undefined | ReadonlyArray<InitialMember>;
}

interface Props extends CommonMatchProps {
  goals: ReadonlyArray<string>;
  fullPasta: null | UFOPasta;
}

export default async function createMatch({
  roomName,
  password,
  isPublic,
  variant,
  isCustom,
  isDraft,
  isLockout,
  goals,
  leagueInfo,
  fullPasta,
  rows,
  cols,
  layers,
  layerRevealSeconds,
  initialDuration,
  initialMembers = [],
}: Props): Promise<string> {
  if (layers < 1 || (layers > 1 && !isLockout)) {
    throw new Error("Only lockout matches can have more than 1 layer");
  }
  if (goals.length !== rows * cols * layers) {
    throw new Error(`Expected ${rows * cols * layers} goals`);
  }
  const userId = await getUserIdNullable();
  const sql = getSql(false);
  const pastaToStore = getFullPasta(fullPasta, variant);
  let hash: null | bigint = null;
  let json: null | string = null;
  const subcategoryNames: string[] = [];
  // TODO: should have client pass in hash and confirm it matches
  if (pastaToStore != null) {
    json = JSON.stringify(pastaToStore);
    hash = hashJson(json);
    const subcategoriesToStore = getAllSubcategories(
      pastaToStore.goals,
      getNonGeneralCategories(pastaToStore),
    );
    const castOptionsToStore = getAllCastOptions(pastaToStore);
    const currentGameOptions = new Set(Object.keys(getGameList(pastaToStore)));

    for (const sc of subcategoriesToStore
      .union(castOptionsToStore)
      .union(currentGameOptions)) {
      subcategoryNames.push(sc);
    }
  }

  const unresolvedNames: Array<string | null> = [];
  const squareIndices = goals.map((_, index) => index);
  for (const name of goals) {
    let unresolvedName = null;
    if (pastaToStore != null) {
      const foundGoal = findGoal(name, pastaToStore);
      if (foundGoal != null && foundGoal.goal !== name) {
        unresolvedName = foundGoal.goal;
      }
    }
    unresolvedNames.push(unresolvedName);
  }

  const memberUserIds = initialMembers.map((m) => m.userId);
  const memberColors = initialMembers.map((m) => m.color);

  const matchInsertSql = sql`INSERT INTO game (
    name,
    password,
    is_public,
    variant,
    is_custom,
    is_draft,
    is_lockout,
    creator_id,
    pasta_id,
    rows,
    cols,
    layers,
    layer_reveal_seconds,
    initial_duration,
    league_game_id
  ) VALUES (
    ${roomName},
    ${password},
    ${bool(isPublic)},
    ${variant},
    ${bool(isCustom)},
    ${bool(isDraft)},
    ${bool(isLockout)},
    ${userId},
    ${hash},
    ${rows},
    ${cols},
    ${layers},
    ${layerRevealSeconds},
    ${initialDuration},
    (SELECT id FROM new_league_game)
  ) RETURNING id`;

  const mainCreateSql = sql`
    WITH

    new_league_game AS (
      INSERT INTO league_game (p1_id, p2_id, week, tier, game_number, season)
      SELECT
        ${leagueInfo?.p1Id ?? null},
        ${leagueInfo?.p2Id ?? null},
        ${leagueInfo?.week ?? null},
        ${leagueInfo?.tier ?? null},
        ${leagueInfo?.gameNumber ?? null},
        ${leagueInfo?.season ?? null}
      WHERE ${bool(leagueInfo != null)}
      RETURNING id
    ),

    input_texts(name, unresolved_name) AS (
      SELECT * FROM unnest(${goals}::text[], ${unresolvedNames}::text[])
    ),

    inserted_texts AS (
      INSERT INTO goal_text (name)
      
      SELECT name
      FROM input_texts
      UNION ALL
      SELECT unresolved_name
      FROM input_texts
      WHERE unresolved_name IS NOT NULL

      ON CONFLICT (name) DO NOTHING
      RETURNING id, name
    ),

    inserted_subcategories AS (
      INSERT INTO subcategory (name)
      SELECT unnest(${subcategoryNames}::text[])
      ON CONFLICT (name) DO NOTHING
    ),

    new_game AS (
      ${matchInsertSql}
    ),

    new_members AS (
      INSERT INTO member (game_id, user_id, player_color, "time", is_invite, override_name)
      SELECT
        new_game.id,
        m.user_id,
        m.color,
        NOW() + m.position * INTERVAL '500 milliseconds',
        TRUE,
        NULL
      FROM unnest(${memberUserIds}::integer[], ${memberColors}::text[])
        WITH ORDINALITY AS m(user_id, color, position)
      CROSS JOIN new_game
    ),

    goal_indices(name, square_index) AS (
      SELECT * FROM unnest(${goals}::text[], ${squareIndices}::smallint[])
    ),

    to_insert_game_goals AS (
      SELECT goal_indices.square_index, goal_text.id
      FROM goal_indices
      INNER JOIN goal_text
      ON goal_text.name = goal_indices.name

      UNION ALL

      SELECT goal_indices.square_index, inserted_texts.id
      FROM goal_indices
      INNER JOIN inserted_texts
      ON inserted_texts.name = goal_indices.name
    ),

    game_goals AS (
      INSERT INTO game_goal (game_id, goal_id, square_index)
      SELECT new_game.id, to_insert_game_goals.id AS goal_id, to_insert_game_goals.square_index 
      FROM to_insert_game_goals
      CROSS JOIN new_game
    )

    SELECT id
    FROM new_game
  `;

  // how should parents work if two identical goal texts
  // can come from different unresolved parents?
  // given an unresolved parent, how do we know the token values???
  const setUnresolvedIdSql = sql`
    WITH input_texts(name, unresolved_name) AS (
      SELECT * FROM unnest(${goals}::text[], ${unresolvedNames}::text[])
    ),
    text_to_update AS (
      SELECT
        goal_text.id,
        unresolved.id AS unresolved_id
      FROM input_texts
      JOIN goal_text
        ON goal_text.name = input_texts.name
      JOIN goal_text unresolved
        ON unresolved.name = input_texts.unresolved_name
      WHERE input_texts.unresolved_name IS NOT NULL
      AND goal_text.unresolved_id IS NULL
    )
    UPDATE goal_text
    SET unresolved_id = text_to_update.unresolved_id
    FROM text_to_update
    WHERE goal_text.id = text_to_update.id
  `;

  const [sqlResult, _] = await Promise.all([
    sql.transaction([mainCreateSql, setUnresolvedIdSql]),
    storePastaIfNecessary(json, hash),
  ]);

  revalidatePath("/matches");

  return String(sqlResult[0][0].id);
}

function getFullPasta(
  fullPasta: UFOPasta | null,
  variant: Variant,
): UFOPasta | null {
  if (fullPasta != null) {
    return fullPasta;
  }
  const metadata = METADATA.find((d) => d.name === variant);
  if (metadata != null && metadata.type === "UFO") {
    return metadata.pasta;
  }
  return null;
}

function bool(val: boolean): "TRUE" | "FALSE" {
  return val ? "TRUE" : "FALSE";
}

async function storePastaIfNecessary(
  json: null | string,
  hash: null | bigint,
): Promise<void> {
  if (json != null && hash != null) {
    return await storePasta(json, hash);
  }
  return;
}
