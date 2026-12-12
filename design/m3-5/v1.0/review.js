const $ = (s) => document.querySelector(s);
let a = true,
  small = false;
function fit() {
  const w = small ? 680 : 1040,
    h = small ? 560 : 760;
  const scale = Math.min(1, (innerWidth - 50) / w, Math.max(0.63, (innerHeight - 218) / h));
  const frame = $("iframe");
  frame.width = w;
  frame.height = h;
  frame.style.transform = "scale(" + scale + ")";
  $(".artboard").style.width = w * scale + "px";
  $(".artboard").style.height = h * scale + "px";
  $("#size").textContent = w + " × " + h + "　⇄";
  $("#foot").textContent =
    (a ? "可交互 · 模拟数据 · 切换场景会重置体验" : "静态方向稿 · 仅供比较布局与视觉") +
    "　/　" +
    w +
    " × " +
    h +
    "　/　" +
    Math.round(scale * 100) +
    "%　·　独立打开可按实际大小体验";
}
function paint() {
  document.body.className = a ? "" : "b";
  $("#a").className = a ? "active" : "";
  $("#b").className = a ? "" : "active";
  $("#a").setAttribute("aria-pressed", a);
  $("#b").setAttribute("aria-pressed", !a);
  $("#title").textContent = a ? "A　对话优先 · 推荐" : "B　代码优先 · 备选";
  $("#desc").textContent = a
    ? "会话单独滚动，工具按需展开。直接在改动旁决定是否写入。"
    : "代码、终端与任务常驻，便于对照调试。窄窗口下对话空间较少。";
  $("#modes").style.display = a ? "flex" : "none";
  const url = a
    ? "index.html?scene=" + $("#scene").value + "&theme=" + $("#theme").value + "&lang=" + $("#lang").value
    : "alternative.html";
  $("iframe").src = url;
  $("#open").href = url;
  fit();
}
$("#a").onclick = () => {
  a = true;
  paint();
};
$("#b").onclick = () => {
  a = false;
  paint();
};
$("#size").onclick = () => {
  small = !small;
  fit();
};
$("#reset").onclick = paint;
document.querySelectorAll("select").forEach((el) => {
  el.onchange = paint;
});
window.onresize = fit;
paint();
