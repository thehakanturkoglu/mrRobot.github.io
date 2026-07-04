import React, { useState, useEffect, useMemo, useCallback } from "react";

/* ============================================================
   FOSFOR — 1978 BBS tarzı retro blog / forum
   Amber CRT fosforu, tarama çizgileri, piksel cursor.
   GitHub Pages sürümü: kalıcılık localStorage ile sağlanır.
   ============================================================ */

const STORAGE_KEY = "fosfor:veri";

// ---- Piksel cursor (SVG data-URI) ----
const CURSOR_ARROW = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24'><path d='M2 1 L2 17 L6 13 L9 20 L12 19 L9 12 L15 12 Z' fill='%23FFB000' stroke='%231A120B' stroke-width='1.5'/></svg>") 2 2, auto`;
const CURSOR_POINT = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24'><rect x='9' y='2' width='6' height='20' fill='%23FFB000' stroke='%231A120B'/><rect x='2' y='9' width='20' height='6' fill='%23FFB000' stroke='%231A120B'/></svg>") 12 12, pointer`;

// ---- Başlangıç (tohum) verisi ----
const SEED_POSTS = [
  {
    id: "p1", author: "okabe_r", title: "Mikroişlemci Devrimi: Z80 ile İlk Adımlar",
    content: "Zilog Z80, 8-bit çağının en zarif tasarımlarından biri. Bu yazıda register mimarisini, interrupt modlarını ve neden hâlâ hobici projelerin kalbinde attığını inceliyoruz.\n\nZ80'in güzelliği sadeliğinde: 158 komut, 4MHz saat hızı ve akıl almaz bir esneklik. Kendi bilgisayarınızı breadboard üzerinde kurmak istiyorsanız başlangıç noktanız burası.\n\nGelecek yazıda: bellek haritalama ve ROM yazma.",
    tags: ["donanim", "retro"], isPublic: true, views: 142, likes: 37, date: "1978-03-12",
  },
  {
    id: "p2", author: "kurisu", title: "Kuantum Tünelleme: Duvardan Geçen Parçacıklar",
    content: "Klasik fizikte bir top, aşamayacağı bir duvara çarpıp geri döner. Kuantum dünyasında ise parçacığın dalga fonksiyonu duvarın öbür tarafına 'sızar'.\n\nTünelleme olmasaydı Güneş parlamazdı: protonlar Coulomb bariyerini klasik olarak asla aşamaz. Füzyon, evrenin en büyük tünelleme deneyidir.\n\nTaramalı tünelleme mikroskobu (STM) bu ilkeyle tek tek atomları görüntüler.",
    tags: ["fizik", "kuantum"], isPublic: true, views: 208, likes: 55, date: "1979-07-04",
  },
  {
    id: "p3", author: "daru", title: "Telefon Hatlarında Gizli Frekanslar: Phreaking Tarihi",
    content: "2600 Hz'lik bir düdük sesiyle uzun mesafe hatlarını yöneten bir nesil vardı. Bu yazı phreaking kültürünün tarihini ve analog telefon şebekesinin nasıl çalıştığını anlatıyor — tamamen tarihsel bir bakış.\n\nMavi kutular, Captain Crunch düdükleri ve in-band signaling'in tasarım hatası... Modern SS7 protokolü bu derslerle doğdu.",
    tags: ["hacker-kulturu", "retro"], isPublic: true, views: 331, likes: 89, date: "1980-01-22",
  },
  {
    id: "p4", author: "okabe_r", title: "Dünya Hattı Teorisi Üzerine Notlar",
    content: "Zaman bir nehir değil, örülmüş bir halat. Her karar bir lif, her lif bir dünya hattı.\n\nBu benim özel araştırma defterim. Divergence ölçümleri: 0.571024, 0.523299, 1.048596...\n\nLaboratuvar Üyesi 004'ün gözlemleri eklenecek.",
    tags: ["bilim-kurgu"], isPublic: false, views: 12, likes: 3, date: "1980-08-13",
  },
  {
    id: "p5", author: "kurisu", title: "BASIC ile İlk Programınız: 10 PRINT Efsanesi",
    content: '10 PRINT CHR$(205.5+RND(1)); : GOTO 10\n\nTek satır. Sonsuz bir labirent. Commodore ekranında akıp giden bu desen, üretken sanatın atasıdır.\n\nBu yazıda satır numaralı programlamanın mantığını, GOTO tartışmasını ve Dijkstra\'nın meşhur mektubunu ele alıyoruz.',
    tags: ["yazilim", "retro", "sanat"], isPublic: true, views: 176, likes: 41, date: "1981-05-30",
  },
  {
    id: "p6", author: "daru", title: "Analog Sentezleyiciler: Voltajla Müzik",
    content: "Moog'un VCO-VCF-VCA zinciri, elektronik müziğin gramerini kurdu. Osilatörden gelen testere dişi dalga, filtreden geçerken karakterini bulur.\n\n70'lerin progresif rock albümlerindeki o sıcak, kalın ses işte bu devrelerden geliyor. Dijital asla tam taklit edemedi — çünkü analogda her nota, sıcaklıkla mikroskobik olarak kayar.",
    tags: ["sanat", "donanim"], isPublic: true, views: 97, likes: 22, date: "1979-11-02",
  },
];

const SEED_USERS = [
  { username: "okabe_r", password: "elpsykongroo" },
  { username: "kurisu", password: "timeleap" },
  { username: "daru", password: "superhacker" },
];

// ---- localStorage yardımcıları ----
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && Array.isArray(d.users) && Array.isArray(d.posts)) return d;
    }
  } catch (e) { /* bozuk veri — tohumla başla */ }
  return { users: SEED_USERS, posts: SEED_POSTS };
}

// Popülerlik ağırlıklı karıştırma: popüler olanın öne çıkma olasılığı yüksek ama sıra her seferinde değişir
function weightedShuffle(posts) {
  return posts
    .map((p) => ({ p, k: Math.pow(Math.random(), 1 / (p.views + p.likes * 3 + 1)) }))
    .sort((a, b) => b.k - a.k)
    .map((x) => x.p);
}

function excerpt(text, n = 140) {
  const clean = text.replace(/\n+/g, " ").trim();
  return clean.length > n ? clean.slice(0, n).trimEnd() + "…" : clean;
}

export default function App() {
  const initial = useMemo(loadData, []);
  const [users, setUsers] = useState(initial.users);
  const [posts, setPosts] = useState(initial.posts);
  const [currentUser, setCurrentUser] = useState(null);
  const [view, setView] = useState({ name: "home" }); // home | post | write | auth | mine
  const [activeTag, setActiveTag] = useState(null);
  const [homeOrder, setHomeOrder] = useState([]);
  const [flash, setFlash] = useState("");

  // ---- Değişiklikleri localStorage'a kaydet ----
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ users, posts })); }
    catch (e) { /* depolama doluysa oturum içi devam */ }
  }, [users, posts]);

  // ---- Anasayfa sıralaması: her girişte yeniden karıştır ----
  useEffect(() => {
    if (view.name === "home") {
      setHomeOrder(weightedShuffle(posts.filter((p) => p.isPublic)).map((p) => p.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.name, posts.length]);

  const allTags = useMemo(() => {
    const s = new Set();
    posts.filter((p) => p.isPublic || p.author === currentUser).forEach((p) => p.tags.forEach((t) => s.add(t)));
    return [...s].sort();
  }, [posts, currentUser]);

  const visibleHome = useMemo(() => {
    const map = Object.fromEntries(posts.map((p) => [p.id, p]));
    let list = homeOrder.map((id) => map[id]).filter(Boolean).filter((p) => p.isPublic);
    if (activeTag) list = list.filter((p) => p.tags.includes(activeTag));
    return list;
  }, [homeOrder, posts, activeTag]);

  const openPost = useCallback((id) => {
    setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, views: p.views + 1 } : p)));
    setView({ name: "post", id });
  }, []);

  const likePost = (id) => setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, likes: p.likes + 1 } : p)));

  const notify = (msg) => { setFlash(msg); setTimeout(() => setFlash(""), 2500); };

  // ============ ALT BİLEŞENLER ============

  const TagButton = ({ tag }) => (
    <button
      onClick={() => setActiveTag(activeTag === tag ? null : tag)}
      className={`kanal px-3 py-1 text-sm border-2 ${activeTag === tag ? "aktif" : ""}`}
    >
      {tag.toUpperCase()}
    </button>
  );

  const PostCard = ({ p }) => (
    <article className="kart border-2 p-4 mb-4" onClick={() => openPost(p.id)}>
      <div className="flex justify-between items-baseline gap-3 flex-wrap">
        <h3 className="baslik text-xl">{p.title}</h3>
        <span className="etiket text-xs">KANAL: {p.tags.map((t) => t.toUpperCase()).join(" · ")}</span>
      </div>
      <p className="mt-2 text-sm govde">{excerpt(p.content)}</p>
      <div className="mt-3 text-xs sayac flex gap-4 flex-wrap">
        <span>▸ YAZAR: {p.author}</span>
        <span>▸ İZLENME: {p.views}</span>
        <span>▸ SİNYAL: +{p.likes}</span>
        {!p.isPublic && <span className="gizli">▸ ■ ÖZEL KAYIT</span>}
      </div>
    </article>
  );

  // ============ GÖRÜNÜMLER ============

  function HomeView() {
    return (
      <div>
        <div className="mb-5">
          <div className="text-xs sayac mb-2">FREKANS SEÇ ▾ (KANAL DÜĞMELERİ)</div>
          <div className="flex flex-wrap gap-2">
            {allTags.map((t) => <TagButton key={t} tag={t} />)}
            {activeTag && (
              <button className="kanal px-3 py-1 text-sm border-2" onClick={() => setActiveTag(null)}>× TÜM YAYIN</button>
            )}
          </div>
        </div>
        <div className="text-xs sayac mb-3">
          {activeTag ? `── ${activeTag.toUpperCase()} KANALI ──` : "── EN GÜÇLÜ SİNYALLER · KARIŞIK YAYIN ──"}
        </div>
        {visibleHome.length === 0 && (
          <div className="kart border-2 p-6 text-center govde">Bu frekansta henüz yayın yok. İlk sinyali sen gönder.</div>
        )}
        {visibleHome.map((p) => <PostCard key={p.id} p={p} />)}
      </div>
    );
  }

  function PostView({ id }) {
    const p = posts.find((x) => x.id === id);
    if (!p) return <div className="govde">KAYIT BULUNAMADI — BANT SİLİNMİŞ.</div>;
    if (!p.isPublic && p.author !== currentUser) {
      return <div className="kart border-2 p-6 govde">■ BU KAYIT ŞİFRELİ. Erişim yalnızca yazara açık.</div>;
    }
    const mine = p.author === currentUser;
    return (
      <article>
        <button className="kanal px-3 py-1 text-sm border-2 mb-4" onClick={() => setView({ name: "home" })}>◂ ANA YAYINA DÖN</button>
        <h2 className="baslik text-3xl mb-1">{p.title}</h2>
        <div className="text-xs sayac mb-4 flex gap-4 flex-wrap">
          <span>YAZAR: {p.author}</span><span>TARİH: {p.date}</span>
          <span>İZLENME: {p.views}</span><span>KANAL: {p.tags.join(", ")}</span>
          {!p.isPublic && <span className="gizli">■ ÖZEL</span>}
        </div>
        <div className="kart border-2 p-5 govde whitespace-pre-wrap text-base leading-relaxed">{p.content}</div>
        <div className="mt-4 flex gap-3 flex-wrap">
          <button className="kanal px-3 py-1 text-sm border-2" onClick={() => likePost(p.id)}>+ SİNYAL GÖNDER ({p.likes})</button>
          {mine && (
            <>
              <button className="kanal px-3 py-1 text-sm border-2"
                onClick={() => setPosts((ps) => ps.map((x) => x.id === p.id ? { ...x, isPublic: !x.isPublic } : x))}>
                {p.isPublic ? "■ ÖZELE AL" : "□ YAYINA AÇ"}
              </button>
              <button className="kanal px-3 py-1 text-sm border-2"
                onClick={() => { setPosts((ps) => ps.filter((x) => x.id !== p.id)); setView({ name: "home" }); notify("KAYIT BANTTAN SİLİNDİ"); }}>
                ✕ KAYDI SİL
              </button>
            </>
          )}
        </div>
      </article>
    );
  }

  function WriteView() {
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [tags, setTags] = useState("");
    const [isPublic, setIsPublic] = useState(true);
    if (!currentUser) return <div className="govde">Yayın yapmak için önce hatta bağlan (GİRİŞ).</div>;
    const submit = () => {
      if (!title.trim() || !content.trim()) { notify("BAŞLIK VE İÇERİK ZORUNLU"); return; }
      const t = tags.split(",").map((x) => x.trim().toLowerCase().replace(/\s+/g, "-")).filter(Boolean);
      const np = {
        id: "p" + Date.now(), author: currentUser, title: title.trim(), content: content.trim(),
        tags: t.length ? t : ["genel"], isPublic, views: 0, likes: 0,
        date: new Date().toISOString().slice(0, 10),
      };
      setPosts((ps) => [np, ...ps]);
      setView({ name: "post", id: np.id });
      notify("YAYIN BANTA KAYDEDİLDİ ▸");
    };
    return (
      <div>
        <h2 className="baslik text-2xl mb-4">YENİ YAYIN KAYDI</h2>
        <label className="text-xs sayac block mb-1">BAŞLIK</label>
        <input className="giris w-full p-2 mb-3 border-2" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Yayın başlığı..." />
        <label className="text-xs sayac block mb-1">İÇERİK</label>
        <textarea className="giris w-full p-2 mb-3 border-2 h-48" value={content} onChange={(e) => setContent(e.target.value)} placeholder="Sinyalini buraya yaz..." />
        <label className="text-xs sayac block mb-1">KANALLAR (virgülle ayır: fizik, retro, yazilim)</label>
        <input className="giris w-full p-2 mb-3 border-2" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="fizik, kuantum" />
        <div className="flex items-center gap-3 mb-4">
          <button className={`kanal px-3 py-1 text-sm border-2 ${isPublic ? "aktif" : ""}`} onClick={() => setIsPublic(true)}>□ HERKESE AÇIK</button>
          <button className={`kanal px-3 py-1 text-sm border-2 ${!isPublic ? "aktif" : ""}`} onClick={() => setIsPublic(false)}>■ ÖZEL</button>
        </div>
        <button className="kanal buyuk px-5 py-2 border-2 text-base" onClick={submit}>▸ YAYINI GÖNDER</button>
      </div>
    );
  }

  function MineView() {
    const mine = posts.filter((p) => p.author === currentUser);
    return (
      <div>
        <h2 className="baslik text-2xl mb-4">KAYIT ARŞİVİM</h2>
        {mine.length === 0 && <div className="govde">Henüz kayıt yok. İlk bandını doldur.</div>}
        {mine.map((p) => <PostCard key={p.id} p={p} />)}
      </div>
    );
  }

  function AuthView() {
    const [mode, setMode] = useState("login");
    const [u, setU] = useState("");
    const [pw, setPw] = useState("");
    const go = () => {
      const uname = u.trim().toLowerCase();
      if (!uname || !pw) { notify("KULLANICI ADI VE PAROLA GEREKLİ"); return; }
      if (mode === "login") {
        const found = users.find((x) => x.username === uname && x.password === pw);
        if (!found) { notify("ERİŞİM REDDEDİLDİ — HAT UYUŞMUYOR"); return; }
        setCurrentUser(uname); setView({ name: "home" }); notify(`HAT AÇILDI ▸ ${uname.toUpperCase()}`);
      } else {
        if (users.some((x) => x.username === uname)) { notify("BU ÇAĞRI KODU KULLANIMDA"); return; }
        setUsers((us) => [...us, { username: uname, password: pw }]);
        setCurrentUser(uname); setView({ name: "home" }); notify("YENİ HAT TAHSİS EDİLDİ ▸");
      }
    };
    return (
      <div className="max-w-md">
        <h2 className="baslik text-2xl mb-4">{mode === "login" ? "HATTA BAĞLAN" : "YENİ HAT TALEBİ"}</h2>
        <label className="text-xs sayac block mb-1">ÇAĞRI KODU (kullanıcı adı)</label>
        <input className="giris w-full p-2 mb-3 border-2" value={u} onChange={(e) => setU(e.target.value)} />
        <label className="text-xs sayac block mb-1">PAROLA</label>
        <input type="password" className="giris w-full p-2 mb-4 border-2" value={pw} onChange={(e) => setPw(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && go()} />
        <div className="flex gap-3 flex-wrap">
          <button className="kanal buyuk px-4 py-2 border-2" onClick={go}>{mode === "login" ? "▸ BAĞLAN" : "▸ KAYIT OL"}</button>
          <button className="kanal px-4 py-2 border-2" onClick={() => setMode(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "HESABIN YOK MU? KAYIT" : "HESABIN VAR MI? GİRİŞ"}
          </button>
        </div>
        <p className="text-xs sayac mt-4">Deneme hattı: okabe_r / elpsykongroo</p>
      </div>
    );
  }

  // ============ ANA ÇERÇEVE ============
  return (
    <div className="ekran min-h-screen">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=VT323&family=IBM+Plex+Mono:wght@400;600&display=swap');

        html, body { margin: 0; padding: 0; background: #1A120B; }

        .ekran {
          --fosfor: #FFB000; --fosfor-soluk: #B87E12; --zemin: #1A120B;
          --panel: #241809; --ahsap: #3E2C1C; --krem: #E8DCC4; --turuncu: #C1440E;
          background:
            repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, transparent 1px, transparent 3px),
            radial-gradient(ellipse at 50% 40%, #2A1C0E 0%, var(--zemin) 75%);
          color: var(--fosfor);
          font-family: 'IBM Plex Mono', monospace;
          cursor: ${CURSOR_ARROW};
          text-shadow: 0 0 6px rgba(255,176,0,0.35);
        }
        .ekran button, .ekran a, .ekran article.kart { cursor: ${CURSOR_POINT}; }
        .baslik { font-family: 'VT323', monospace; letter-spacing: 1px; color: var(--fosfor); }
        .govde { color: var(--krem); text-shadow: none; }
        .sayac { color: var(--fosfor-soluk); }
        .gizli { color: var(--turuncu); }
        .kart { background: var(--panel); border-color: var(--ahsap); transition: transform .08s steps(2), border-color .08s; }
        .kart:hover { border-color: var(--fosfor); transform: translate(-2px,-2px); box-shadow: 4px 4px 0 var(--ahsap); }
        .kanal { background: var(--ahsap); border-color: var(--fosfor-soluk); color: var(--krem);
          font-family: 'IBM Plex Mono', monospace; box-shadow: inset 0 -3px 0 rgba(0,0,0,.45); }
        .kanal:hover { border-color: var(--fosfor); color: var(--fosfor); }
        .kanal.aktif { background: var(--fosfor); color: var(--zemin); border-color: var(--fosfor); text-shadow: none; }
        .kanal.buyuk { background: var(--turuncu); border-color: var(--turuncu); color: var(--krem); }
        .kanal.buyuk:hover { background: var(--fosfor); color: var(--zemin); }
        .giris { background: #120C06; border-color: var(--ahsap); color: var(--fosfor);
          font-family: 'IBM Plex Mono', monospace; outline: none; cursor: text; }
        .giris:focus { border-color: var(--fosfor); box-shadow: 0 0 8px rgba(255,176,0,.3); }
        .titrek { animation: titre 4s infinite steps(1); }
        @keyframes titre { 0%,96% { opacity: 1; } 97% { opacity: .6; } 98% { opacity: 1; } 99% { opacity: .75; } }
        @media (prefers-reduced-motion: reduce) { .titrek { animation: none; } .kart:hover { transform: none; } }
        .flash-bar { animation: kay 0.15s steps(3); }
        @keyframes kay { from { transform: translateY(-100%); } to { transform: translateY(0); } }
      `}</style>

      {/* Üst bant */}
      {flash && (
        <div className="flash-bar fixed top-0 left-0 right-0 z-50 text-center py-2 text-sm"
          style={{ background: "#C1440E", color: "#E8DCC4" }}>▸ {flash}</div>
      )}

      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Masthead */}
        <header className="titrek border-4 p-4 mb-6" style={{ borderColor: "var(--ahsap)", background: "var(--panel)" }}>
          <pre className="baslik text-2xl leading-none select-none" style={{ fontSize: "clamp(18px, 4.5vw, 30px)" }}>
{`╔═══════════════════════════╗
║  F O S F O R  ·  BBS 78   ║
╚═══════════════════════════╝`}
          </pre>
          <div className="text-xs sayac mt-2">AMBER EKRAN BÜLTEN SİSTEMİ · KANAL AÇIK · {new Date().toISOString().slice(0, 10)}</div>
        </header>

        {/* Navigasyon */}
        <nav className="flex flex-wrap gap-2 mb-6">
          <button className={`kanal px-3 py-1 text-sm border-2 ${view.name === "home" ? "aktif" : ""}`} onClick={() => setView({ name: "home" })}>ANA YAYIN</button>
          {currentUser && (
            <>
              <button className={`kanal px-3 py-1 text-sm border-2 ${view.name === "write" ? "aktif" : ""}`} onClick={() => setView({ name: "write" })}>+ YENİ YAYIN</button>
              <button className={`kanal px-3 py-1 text-sm border-2 ${view.name === "mine" ? "aktif" : ""}`} onClick={() => setView({ name: "mine" })}>ARŞİVİM</button>
            </>
          )}
          <span className="flex-1" />
          {currentUser ? (
            <>
              <span className="text-xs sayac self-center">HAT: {currentUser.toUpperCase()}</span>
              <button className="kanal px-3 py-1 text-sm border-2" onClick={() => { setCurrentUser(null); setView({ name: "home" }); notify("HAT KAPATILDI"); }}>ÇIKIŞ</button>
            </>
          ) : (
            <button className={`kanal px-3 py-1 text-sm border-2 ${view.name === "auth" ? "aktif" : ""}`} onClick={() => setView({ name: "auth" })}>GİRİŞ / KAYIT</button>
          )}
        </nav>

        {/* İçerik */}
        <main>
          {view.name === "home" && <HomeView />}
          {view.name === "post" && <PostView id={view.id} />}
          {view.name === "write" && <WriteView />}
          {view.name === "mine" && <MineView />}
          {view.name === "auth" && <AuthView />}
        </main>

        <footer className="mt-10 pt-4 text-xs sayac border-t-2" style={{ borderColor: "var(--ahsap)" }}>
          FOSFOR BBS · 300 BAUD · TÜM HAKLAR ETERE YAYILDI · EL PSY KONGROO
        </footer>
      </div>
    </div>
  );
}
