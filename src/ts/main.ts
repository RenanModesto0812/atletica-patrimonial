import { initNav } from "./lib/nav";
import { initHome } from "./pages/home";

function pageName(): string {
  const file = window.location.pathname.split("/").pop() || "index.html";
  return file.replace(".html", "") || "index";
}

async function boot(): Promise<void> {
  initNav();

  const page = pageName();
  if (page === "index" || page === "") {
    await initHome();
  }
}

void boot();
