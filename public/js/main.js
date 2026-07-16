import { initNav } from "./nav.js";
import { initHome } from "./home.js";

initNav();

const file = (location.pathname.split("/").pop() || "index.html").replace(".html", "") || "index";
if (file === "index" || file === "") {
  initHome();
}
