// Анивчилгүй dark mode: React ачаалагдахаас өмнө class тохируулна
(function () {
  try {
    var t = JSON.parse(localStorage.getItem("volt-theme") || "{}").state?.theme || "system";
    var dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    if (dark) document.documentElement.classList.add("dark");
  } catch (e) {}
})();
