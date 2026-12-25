/*
 * Page « Copier le code » ouverte depuis l'e-mail de connexion (go-rdv.app/code#123456).
 * Le code est après « # » : le navigateur ne l'envoie jamais au serveur. Page statique, sans mise en page
 * du site ni mesure d'audience ; le code est retiré de l'adresse dès l'ouverture.
 */
export const dynamic = "force-static";

const HTML = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><title>Votre code · Go RDV</title>
<style>
  html,body{margin:0;background:#FAFAF9;color:#0F0F10;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}
  main{max-width:420px;margin:0 auto;padding:64px 24px;text-align:center}
  img{width:84px;height:auto;margin-bottom:36px}
  p{color:#5F6064;font-size:15px;line-height:1.5;margin:0 0 18px}
  #code{font-size:44px;font-weight:700;letter-spacing:.3em;padding:22px 0 22px .3em;background:#fff;border:1px solid #D6D6DA;border-radius:18px;margin:0 0 18px;-webkit-user-select:all;user-select:all}
  button{width:100%;padding:17px;border:0;border-radius:999px;background:#0F0F10;color:#FAFAF9;font:500 17px/1 inherit;cursor:pointer}
  button.ok{background:#1f7a4d}
  .petit{font-size:13px;margin-top:18px}
</style></head>
<body><main>
  <img src="/logo/go-rdv-noir.png" alt="go rdv">
  <p id="intro">Votre code de connexion :</p>
  <div id="code">––––––</div>
  <button id="copier" type="button">Copier le code</button>
  <p class="petit" id="suite">Revenez ensuite dans l'appli Go RDV et collez-le.</p>
</main>
<script>
  (function () {
    var code = (location.hash || "").slice(1).replace(/\\D/g, "").slice(0, 10);
    history.replaceState(null, "", location.pathname);
    var el = document.getElementById("code"), btn = document.getElementById("copier");
    if (!code) { el.textContent = "?"; document.getElementById("intro").textContent = "Code introuvable : ouvrez de nouveau le lien de l'e-mail."; btn.style.display = "none"; return; }
    el.textContent = code;
    function fait() { btn.textContent = "Code copié ✓"; btn.className = "ok"; }
    function secours() {
      var r = document.createRange(); r.selectNodeContents(el);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      try { if (document.execCommand("copy")) { fait(); return; } } catch (e) {}
      btn.textContent = "Touchez le code puis « Copier »";
    }
    function fini() {
      fait();
      document.getElementById("intro").textContent = "C'est copié !";
      document.getElementById("suite").textContent = "Vous pouvez fermer cet onglet et coller le code (Ctrl+V ou ⌘V).";
      try { window.close(); } catch (e) {}
    }
    // Copie automatique dès l'ouverture (Chrome, Edge, Android) : un seul clic dans l'e-mail suffit.
    // Safari et Firefox exigent un geste : la copie se fait alors au premier toucher n'importe où sur la page.
    var copie = false;
    function essayer(geste) {
      if (copie) return;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(function () { copie = true; fini(); }, function () { if (geste) secours(); });
      else if (geste) secours();
    }
    essayer(false);
    window.addEventListener("focus", function () { essayer(false); });
    document.addEventListener("pointerdown", function () { essayer(true); }, { once: true });
    btn.addEventListener("click", function () { copie = false; essayer(true); });
  })();
</script>
</body></html>`;

export function GET() {
  return new Response(HTML, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=3600", "x-robots-tag": "noindex" } });
}
