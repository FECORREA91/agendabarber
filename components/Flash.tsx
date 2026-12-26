import { ui } from "./ui";

type Props = {
  searchParams: Record<string, string | string[] | undefined>;
};

/** Mensaje de resultado que las server actions del panel pasan por la URL (?ok= / ?error=). */
export function Flash({ searchParams }: Props) {
  const ok = typeof searchParams.ok === "string" ? searchParams.ok : null;
  const error = typeof searchParams.error === "string" ? searchParams.error : null;
  if (error) return <p role="alert" className={`${ui.error} mb-4`}>{error}</p>;
  if (ok) return <p role="status" className={`${ui.success} mb-4`}>{ok}</p>;
  return null;
}
