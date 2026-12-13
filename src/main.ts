/* Açılış: olay dinleyicileri, kayıtların yüklenmesi, sorular, ilk ekran. */
import { Sound } from "./audio/sound";
import { setSample } from "./core/ai";
import { loadData, POOL } from "./core/pool";
import { bump, S, Store } from "./core/store";
import { sleep } from "./lib/time";
import { refreshAiBox } from "./ui/ai-panel";
import { $, $$, $opt } from "./ui/dom";
import { EXAM } from "./ui/exam";
import { modal } from "./ui/modal";
import { installPlayKeys, PLAY } from "./ui/play";
import { installExamScreen } from "./ui/screens/exam";
import { installPractice } from "./ui/screens/practice";
import { installRun } from "./ui/screens/run";
import { openSettings } from "./ui/settings";
import { applyTheme, bindActions, go, main, render, updateTop } from "./ui/shell";

function installShell(): void {
  $$(".nav button").forEach(b => b.addEventListener("click", () => go(b.dataset.go || "map")));
  $("#btnSettings").addEventListener("click", openSettings);

  // Her tıklamada kısa bir "tık". Sonucu kendi sesiyle duyulan güven düğmeleri ve sessiz test modu hariç.
  document.addEventListener("click", e => {
    if (EXAM.active || !(e.target instanceof Element)) return;
    const t = e.target.closest("button, summary, a, select, .switch, [role=button], [data-gate]");
    if (!t || t.getAttribute("aria-disabled") === "true" || t.matches("[data-conf]")) return;
    Sound.click();
  }, true);

  // Tarayıcılar sesi ancak ilk kullanıcı hareketinden sonra açar.
  const firstGesture = () => {
    document.removeEventListener("pointerdown", firstGesture, true);
    document.removeEventListener("keydown", firstGesture, true);
    if (Sound.ensure()) { Sound.setVolume(S().volume ?? .6); Sound.setTrack(PLAY.run ? PLAY.run.gate.level : "lobby"); Sound.sync(); }
  };
  document.addEventListener("pointerdown", firstGesture, true);
  document.addEventListener("keydown", firstGesture, true);
  document.addEventListener("visibilitychange", () => { if (!Sound.ready) return; if (document.hidden) Sound.suspend(); else Sound.resume(); });
}

async function boot(): Promise<void> {
  installShell(); installPlayKeys();
  installRun(); installPractice(); installExamScreen();

  Store.load(); applyTheme();
  const cl = window.claude;
  if (cl && typeof cl.use === "function") {
    Promise.race([cl.use("sample"), sleep(10000).then(() => null)]).then(s => { setSample(s || null); refreshAiBox(); }).catch(() => {});
  }
  const dbP = Store.connect();
  await loadData();
  render();
  if (!POOL.size) main.innerHTML = `<div class="wrap"><div class="empty">Soru verisi yüklenemedi. data/manifest.json dosyasını kontrol et.</div></div>`;
  await dbP;
  bump(); applyTheme();
  if (!PLAY.active && !EXAM.active) render(); else updateTop();
  if (!S().placementAsked && !Object.keys(Store.attempts).length && !PLAY.active && !EXAM.active && !$opt(".overlay")) welcome();
}

// İlk açılış: uygulamayı tanıt, seviye testini öner (bir kez sorulur).
function welcome(): void {
  Store.setSettings({ placementAsked: true });
  const m = modal(`<p class="eyebrow">Hoş geldin</p><h2>Bilgisayar mühendisliği, 101'den 402'ye</h2>
    <p class="muted">13 dal, yüzlerce kavram sorusu. Kod yazmak yok; anlayıp anlamadığın ölçülür. Her cevaptan sonra neden doğru olduğunu ve her yanlış şıkkın neden yanlış olduğunu görürsün.</p>
    <p class="muted">Önce 30 dakikalık bir seviye testi çözersen haritan hangi dallardan başlaman gerektiğini gösterir.</p>
    <div class="row"><button class="btn primary grow" data-act="exam:placement">Seviye testine başla</button><button class="btn grow" data-close>Önce göz atayım</button></div>`);
  bindActions(m.el);
  m.el.addEventListener("click", e => { if (e.target instanceof Element && e.target.closest("[data-act]")) m.close(); });
}

void boot();
