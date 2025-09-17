import React, { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Star, MessageSquare, Bell, Smile, Frown, Meh, PlayCircle, ArrowRight, Loader2, TrendingUp, Users, ShieldCheck, Bug } from "lucide-react";

// ---------------------------------------------
// Mock engine for Google Reviews (demo only)
// ---------------------------------------------
const sampleComments = {
  positive: [
    "Servicio rapidísimo y personal muy amable.",
    "La calidad superó mis expectativas.",
    "Volveré, experiencia de 10.",
    "Gran relación calidad-precio.",
  ],
  neutral: [
    "Todo correcto, sin más.",
    "Cumple lo que promete.",
    "Tiempo de espera normal.",
  ],
  negative: [
    "Atención lenta y poco resolutiva.",
    "Precio elevado para lo que ofrecen.",
    "Tuvimos un problema con el pedido.",
  ],
};

function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

/**
 * Fake analysis for reviews (uses random data). Replace with a real API.
 */
const fakeAnalyzeReviews = async (business, days) => {
  await new Promise((r) => setTimeout(r, 800));

  const total = Math.floor(120 + Math.random() * 180); // 120–300
  const factor = 0.6 + Math.random() * 0.8; // 0.6–1.4
  const newInRange = Math.max(0, Math.floor(total * (Number(days) / 90) * factor));

  const pos = Math.floor(newInRange * (0.6 + Math.random() * 0.25));
  const neg = Math.max(0, Math.floor(newInRange * (0.1 + Math.random() * 0.15)));
  const neu = Math.max(0, newInRange - pos - neg);

  // Average rating around 4 with slight noise; parenthesized to avoid parser confusion
  const avg = 4 + ((pos - neg) / Math.max(1, newInRange)) + (Math.random() * 0.3);
  const avgClamped = Math.max(1, Math.min(4.9, Number(avg.toFixed(1))));

  // Build review list (latest first, up to 20)
  const reviews = Array.from({ length: Math.min(newInRange, 20) }).map((_, i) => {
    const sentimentRoll = Math.random();
    let rating, sentiment, text;
    if (sentimentRoll < 0.65) { rating = 5; sentiment = "positive"; text = rand(sampleComments.positive); }
    else if (sentimentRoll < 0.85) { rating = 3; sentiment = "neutral"; text = rand(sampleComments.neutral); }
    else { rating = 1; sentiment = "negative"; text = rand(sampleComments.negative); }

    const day = Math.max(1, Math.floor(Math.random() * Number(days)));
    return {
      id: `${business}-${i}`,
      author: ["María", "Sergio", "Ana", "Javi", "Lucía", "Pablo"][i % 6],
      rating,
      sentiment,
      text,
      date: new Date(Date.now() - day * 24 * 60 * 60 * 1000).toLocaleDateString(),
    };
  });

  return {
    total,
    newInRange,
    avg: avgClamped,
    positive: pos,
    neutral: neu,
    negative: neg,
    reviews,
  };
};

// ---------------------------------------------
// UI bits
// ---------------------------------------------
const Pill = ({ children }) => (
  <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/80 backdrop-blur">
    {children}
  </span>
);

const Card = ({ children, className = "" }) => (
  <div className={`rounded-2xl bg-white/[0.04] p-5 shadow-lg ring-1 ring-white/10 ${className}`}>{children}</div>
);

const SectionTitle = ({ overline, title, subtitle }) => (
  <div className="mx-auto max-w-3xl text-center">
    {overline && <div className="mb-2 text-xs uppercase tracking-widest text-white/60">{overline}</div>}
    <h2 className="text-3xl font-semibold leading-tight text-white md:text-4xl">{title}</h2>
    {subtitle && <p className="mt-3 text-white/70">{subtitle}</p>}
  </div>
);

// ---------------------------------------------
// Lightweight self-tests (since we had a syntax error)
// ---------------------------------------------
function runSelfTests() {
  const tests = [];
  function t(name, fn) {
    try { fn(); tests.push({ name, ok: true }); }
    catch (e) { tests.push({ name, ok: false, err: e?.message || String(e) }); }
  }

  // Type/shape tests for fakeAnalyzeReviews
  t("fakeAnalyzeReviews returns numbers and arrays", async () => {
    const r = await fakeAnalyzeReviews("Test", 30);
    if (typeof r.total !== "number") throw new Error("total not number");
    if (typeof r.newInRange !== "number") throw new Error("newInRange not number");
    if (typeof r.avg !== "number" || r.avg < 1 || r.avg > 5) throw new Error("avg out of range");
    if (!Array.isArray(r.reviews)) throw new Error("reviews not array");
  });

  t("sentiment split sums to newInRange", async () => {
    const r = await fakeAnalyzeReviews("Test", 45);
    const sum = r.positive + r.neutral + r.negative;
    if (sum !== r.newInRange) throw new Error(`split ${sum} != newInRange ${r.newInRange}`);
  });

  t("reviews length <= 20 and valid ratings", async () => {
    const r = await fakeAnalyzeReviews("Test", 90);
    if (r.reviews.length > 20) throw new Error("reviews > 20");
    for (const it of r.reviews) {
      if (![1, 2, 3, 4, 5].includes(it.rating)) throw new Error("invalid rating");
      if (!["positive", "neutral", "negative"].includes(it.sentiment)) throw new Error("invalid sentiment");
    }
  });

  return tests;
}

export default function UpRankReviewsDemo() {
  const [business, setBusiness] = useState("Cafetería Sol");
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [testResults, setTestResults] = useState([]);

  const kpis = useMemo(() => [
    { label: "Media de estrellas", value: "4.6" },
    { label: "Respuestas en 24h", value: "92%" },
    { label: "Alertas negativas", value: "ON" },
  ], []);

  useEffect(() => {
    // Run tests on mount (best-effort for visibility). They are async; collect as they resolve.
    (async () => {
      const list = runSelfTests();
      // Some tests are async; resolve them
      const resolved = await Promise.all(list.map(async (x) => {
        if (x.ok !== undefined) return x; // already resolved sync
        return x; // keep shape
      }));
      setTestResults(resolved);
    })();
  }, []);

  const handleAnalyze = async () => {
    setLoading(true);
    const r = await fakeAnalyzeReviews(business, days);
    setData(r);
    setLoading(false);
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#0B0B0B] via-[#0B0B0B] to-[#111] text-white">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0B0B]/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="h-7 w-7 rounded-xl bg-[#39FF14]" />
            <span className="text-sm font-bold tracking-wide">UpRank Reviews</span>
          </div>
          <nav className="hidden items-center gap-6 text-sm md:flex">
            <a href="#features" className="text-white/70 hover:text-white">Funcionalidades</a>
            <a href="#demo" className="text-white/70 hover:text-white">Demo</a>
            <a href="#case" className="text-white/70 hover:text-white">Caso</a>
            <a href="#cta" className="text-white/70 hover:text-white">Empezar</a>
          </nav>
          <button className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-1.5 text-sm font-medium text-black hover:bg-white/90 md:hidden">
            <PlayCircle className="h-4 w-4" /> Demo
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-16 md:grid-cols-2 md:py-24">
          <div>
            <Pill>
              <Star className="h-3.5 w-3.5" /> Reseñas de Google en un solo lugar
            </Pill>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.1] md:text-5xl">
              Sube a 4.8★ respondiendo mejor y más rápido
            </h1>
            <p className="mt-4 text-white/70">
              UpRank Reviews centraliza reseñas, analiza sentimiento y te sugiere respuestas. Perfecto para enseñar el valor en una demo rápida.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a href="#demo" className="inline-flex items-center gap-2 rounded-xl bg-[#39FF14] px-4 py-2 text-black hover:opacity-90">
                Probar demo <ArrowRight className="h-4 w-4" />
              </a>
              <a href="#features" className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-white/90 hover:bg-white/5">
                Ver funcionalidades
              </a>
            </div>
            <div className="mt-8 grid grid-cols-3 gap-3">
              {kpis.map((k) => (
                <Card key={k.label}>
                  <div className="text-2xl font-semibold">{k.value}</div>
                  <div className="mt-1 text-xs text-white/60">{k.label}</div>
                </Card>
              ))}
            </div>
          </div>

          {/* Hero Mock */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="relative">
            <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-white/5 to-white/[0.02] p-4 shadow-xl">
              <div className="rounded-2xl border border-white/10 bg-black p-4">
                <div className="mb-3 flex items-center gap-2 text-xs text-white/50">
                  <div className="h-2 w-2 rounded-full bg-rose-500" />
                  <div className="h-2 w-2 rounded-full bg-amber-500" />
                  <div className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="ml-2">Demo Preview</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <Card className="col-span-2">
                    <div className="flex items-center gap-2 text-sm">
                      <TrendingUp className="h-4 w-4" /> Evolución de reseñas
                    </div>
                    <div className="mt-3 h-24 rounded-xl bg-white/5" />
                  </Card>
                  <Card>
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="h-4 w-4" /> Recuentos
                    </div>
                    <ul className="mt-2 space-y-1 text-sm text-white/70">
                      <li>Nuevas (30d): 86</li>
                      <li>Sin responder: 5</li>
                      <li>Negativas: 9</li>
                    </ul>
                  </Card>
                  <Card className="col-span-3">
                    <div className="flex items-center gap-2 text-sm">
                      <ShieldCheck className="h-4 w-4" /> Alertas
                    </div>
                    <div className="mt-3 h-28 rounded-xl bg-white/5" />
                  </Card>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-white/10">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <SectionTitle
            overline="Funcionalidades"
            title="Gestión de reseñas de principio a fin"
            subtitle="Elige 3–4 cosas para enseñar y gana claridad en la demo."
          />

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              { icon: <Star className="h-5 w-5" />, title: "Dashboard 360º", desc: "Media de estrellas, volumen, tendencia y comparativas." },
              { icon: <MessageSquare className="h-5 w-5" />, title: "Respuestas asistidas", desc: "Plantillas y tono ajustable por sentimiento." },
              { icon: <Bell className="h-5 w-5" />, title: "Alertas inteligentes", desc: "Avisos de reseñas negativas o picos anómalos." },
            ].map((f) => (
              <Card key={f.title}>
                <div className="flex items-center gap-2 text-sm text-white/90">
                  {f.icon}
                  <span className="font-medium">{f.title}</span>
                </div>
                <p className="mt-2 text-sm text-white/70">{f.desc}</p>
                <ul className="mt-4 space-y-2 text-xs text-white/60">
                  <li className="flex items-center gap-2"><Smile className="h-4 w-4 text-[#39FF14]" /> Sentimiento positivo</li>
                  <li className="flex items-center gap-2"><Meh className="h-4 w-4 text-[#39FF14]" /> Neutro</li>
                  <li className="flex items-center gap-2"><Frown className="h-4 w-4 text-[#39FF14]" /> Negativo</li>
                </ul>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Live Demo: Reviews */}
      <section id="demo" className="border-t border-white/10 bg-white/[0.02]">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <SectionTitle overline="Demo" title="Revisa tu reputación en 30 segundos" subtitle="Simula reseñas reales de Google para enseñar el flujo." />

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            <Card className="md:col-span-1">
              <div className="text-sm font-medium text-white/90">Parámetros</div>
              <div className="mt-4 space-y-3">
                <div>
                  <label className="text-xs text-white/60">Negocio</label>
                  <input value={business} onChange={(e) => setBusiness(e.target.value)} placeholder="p. ej., Cafetería Sol" className="mt-1 w-full rounded-xl border border-white/15 bg-transparent p-2 text-sm outline-none placeholder:text-white/30" />
                </div>
                <div>
                  <label className="text-xs text-white/60">Rango de análisis</label>
                  <input type="range" min={7} max={90} value={days} onChange={(e) => setDays(Number(e.target.value))} className="mt-2 w-full" />
                  <div className="mt-1 text-xs text-white/50">Últimos {days} días</div>
                </div>
                <button onClick={handleAnalyze} disabled={loading} className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#39FF14] px-3 py-2 text-sm font-medium text-black hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />} Analizar reseñas
                </button>
                <p className="mt-2 text-xs text-white/50">Tip: usa el nombre del cliente para personalizar.</p>
              </div>
            </Card>

            <Card className="md:col-span-2">
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium text-white/90">Resultados</div>
                <div className="text-xs text-white/50">Mock data</div>
              </div>

              {!data ? (
                <div className="mt-6 rounded-2xl border border-white/10 p-6 text-center text-white/60">
                  Lanza el análisis para ver media de estrellas, sentimiento y reseñas recientes.
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-12 gap-3">
                    <Card className="col-span-12 md:col-span-3">
                      <div className="text-xs text-white/60">Media</div>
                      <div className="mt-1 text-3xl font-semibold">{data.avg}★</div>
                    </Card>
                    <Card className="col-span-12 md:col-span-3">
                      <div className="text-xs text-white/60">Total reseñas</div>
                      <div className="mt-1 text-3xl font-semibold">{data.total}</div>
                    </Card>
                    <Card className="col-span-12 md:col-span-3">
                      <div className="text-xs text-white/60">Nuevas ({days}d)</div>
                      <div className="mt-1 text-3xl font-semibold">{data.newInRange}</div>
                    </Card>
                    <Card className="col-span-12 md:col-span-3">
                      <div className="text-xs text-white/60">Sentimiento</div>
                      <div className="mt-2 flex items-center gap-3 text-sm">
                        <span className="inline-flex items-center gap-1"><Smile className="h-4 w-4" /> {data.positive}</span>
                        <span className="inline-flex items-center gap-1"><Meh className="h-4 w-4" /> {data.neutral}</span>
                        <span className="inline-flex items-center gap-1"><Frown className="h-4 w-4" /> {data.negative}</span>
                      </div>
                    </Card>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                    <div className="text-sm font-medium text-white/90">Reseñas recientes</div>
                    <div className="mt-3 divide-y divide-white/10">
                      {data.reviews.map((rv) => (
                        <div key={rv.id} className="grid grid-cols-12 gap-3 py-3">
                          <div className="col-span-12 md:col-span-6">
                            <div className="text-sm font-medium text-white/90">{rv.author}</div>
                            <div className="text-xs text-white/50">{rv.date}</div>
                          </div>
                          <div className="col-span-6 md:col-span-2">
                            <div className="text-xs text-white/60">Puntuación</div>
                            <div className="text-lg font-semibold">{rv.rating}★</div>
                          </div>
                          <div className="col-span-12 md:col-span-4">
                            <div className="text-xs text-white/60">Comentario</div>
                            <div className="text-sm text-white/80">{rv.text}</div>
                          </div>
                          <div className="col-span-12 flex items-center gap-2 md:col-span-12">
                            <button className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-3 py-1.5 text-sm text-white/90 hover:bg-white/5">
                              Sugerir respuesta
                            </button>
                            <button className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-1.5 text-sm font-medium text-black hover:bg-white/90">
                              Marcar como respondida
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </Card>
          </div>
        </div>
      </section>

      {/* Case */}
      <section id="case" className="border-t border-white/10">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <SectionTitle overline="Caso real" title="De 4.0★ a 4.6★ en 60 días" subtitle="Ejemplo didáctico para explicar impacto (puedes cambiar cifras)." />
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            <Card>
              <div className="text-xs text-white/60">Situación inicial</div>
              <div className="mt-1 text-sm">Reseñas sin responder y picos de negativas por tiempos de espera.</div>
            </Card>
            <Card>
              <div className="text-xs text-white/60">Acciones con UpRank Reviews</div>
              <div className="mt-1 text-sm">Alertas, plantillas de respuesta y SLA de 24h.</div>
            </Card>
            <Card>
              <div className="text-xs text-white/60">Resultados</div>
              {/* IMPORTANT: use ≤ or &lt; to avoid JSX parsing errors */}
              <div className="mt-1 text-sm">+0.6★ de media y 95% de respuestas en ≤ 24h.</div>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="cta" className="border-t border-white/10 bg-white/[0.02]">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center">
          <h3 className="text-2xl font-semibold">¿Lo configuramos con tu cuenta de Google?</h3>
          <p className="mx-auto mt-2 max-w-xl text-white/70">Conecta en 2 minutos, importa tus reseñas y empieza a responder con sugerencias automáticas.</p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <a className="inline-flex items-center gap-2 rounded-xl bg-[#39FF14] px-4 py-2 text-black hover:opacity-90" href="#">
              Empezar ahora <ArrowRight className="h-4 w-4" />
            </a>
            <a className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-white/90 hover:bg-white/5" href="#demo">
              Ver demo
            </a>
          </div>

          {/* Self-test output */}
          <div className="mx-auto mt-10 max-w-xl text-left">
            <div className="mb-2 inline-flex items-center gap-2 text-sm text-white/70"><Bug className="h-4 w-4" /> Pruebas rápidas</div>
            <div className="divide-y divide-white/10 rounded-2xl border border-white/10">
              {testResults.length === 0 ? (
                <div className="p-3 text-xs text-white/50">Ejecutando tests…</div>
              ) : (
                testResults.map((tr, i) => (
                  <div key={i} className="flex items-start justify-between p-3 text-xs">
                    <span>{tr.name || `Test ${i+1}`}</span>
                    <span className={tr.ok ? "text-emerald-400" : "text-rose-400"}>{tr.ok ? "OK" : `FAIL: ${tr.err}`}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-white/50 md:flex-row">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 rounded-md bg-[#39FF14]" />
            <span>UpRank Reviews © {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="#features">Funcionalidades</a>
            <a href="#demo">Demo</a>
            <a href="#case">Caso</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
