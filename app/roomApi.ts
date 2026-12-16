export function getRoomLink(id: string, password: string | null): string {
  if (password == null) {
    return `/room/${id}`;
  }
  const searchParams = new URLSearchParams({
    p: password,
  });
  return `/room/${id}?${searchParams.toString()}`;
}
