import fs from "fs";
import path from "path";

/** getStaticProps result shared by the pages: last recorded status data */
export function getInitialStatusProps() {
  let initialData = null;
  try {
    const file = path.join(process.cwd(), "public", "status-data.json");
    initialData = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    console.error("Failed to load initial status data:", e);
  }
  return { props: { initialData }, revalidate: 60 };
}
