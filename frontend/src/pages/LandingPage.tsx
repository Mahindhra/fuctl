import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  BrainCircuit,
  ChevronDown,
  Cpu,
  Database,
  Eye,
  Flower2,
  Layers,
  Microscope,
  ScanLine,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { BotanicalFlowerScene } from '../three/BotanicalFlowerScene';
import {
  AnimatedCounter,
  MagneticButton,
  ScrollReveal,
  TiltCard,
} from '../animations/MotionPrimitives';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { flowerService, modelService } from '../services/api';
import type { FlowerSpecies, ModelDetail } from '../types';

gsap.registerPlugin(ScrollTrigger);

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Botanical Capture & Validation',
    description:
      'Drag-and-drop JPG/PNG specimens are validated for format, dimensions, and RGB integrity before entering the tensor pipeline.',
    icon: UploadCloud,
  },
  {
    step: '02',
    title: 'Architecture-Specific Preprocessing',
    description:
      'Images are resized (299×299 for InceptionV3, 224×224 for MobileNetV2 & EfficientNetB0) and normalized with exact ImageNet transforms.',
    icon: ScanLine,
  },
  {
    step: '03',
    title: 'Transfer Learning Inference',
    description:
      'Fine-tuned convolutional backbones extract petal curvature, stamen geometry, and color gradients to compute top-5 softmax probabilities.',
    icon: BrainCircuit,
  },
  {
    step: '04',
    title: 'Grad-CAM Visual Attribution',
    description:
      'Gradient-weighted Class Activation Mapping highlights the exact anatomical regions driving the neural decision.',
    icon: Eye,
  },
];

const MODEL_ARCHITECTURES = [
  {
    name: 'InceptionV3',
    input: '299 × 299 × 3',
    strength: 'Multi-scale factorized convolutions capture both fine petal venation and global corolla structure.',
    badge: 'Multi-Scale Precision',
  },
  {
    name: 'MobileNetV2',
    input: '224 × 224 × 3',
    strength: 'Inverted residual blocks and depthwise separable convolutions deliver ultra-low-latency edge inference.',
    badge: 'Low-Latency Edge',
  },
  {
    name: 'EfficientNetB0',
    input: '224 × 224 × 3',
    strength: 'Compound depth/width/resolution scaling maximizes representational accuracy per FLOP.',
    badge: 'Compound Scaling',
  },
];

const BOTANICAL_FAMILIES = [
  {
    name: 'Orchidaceae',
    examples: 'Phalaenopsis, Moon Orchid, Hard-leaved Pocket Orchid',
    trait: 'Bilateral symmetry & labellum lip morphology',
  },
  {
    name: 'Asteraceae',
    examples: 'Sunflower, Shasta Daisy, Gazania, Barberton Daisy',
    trait: 'Dense composite capitulum ray & disc florets',
  },
  {
    name: 'Nymphaeaceae & Nelumbonaceae',
    examples: 'Water Lily, Sacred Lotus',
    trait: 'Radial multi-whorl petal geometry & aquatic sheen',
  },
  {
    name: 'Rosaceae & Liliaceae',
    examples: 'Garden Rose, Peruvian Lily, Tiger Lily, Stargazer',
    trait: 'Layered imbricate petals & spotted tepal patterns',
  },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const heroRef = useRef<HTMLDivElement>(null);
  const [models, setModels] = useState<ModelDetail[]>([]);
  const [modelsTrained, setModelsTrained] = useState<boolean>(false);
  const [sampleFlowers, setSampleFlowers] = useState<FlowerSpecies[]>([]);

  useEffect(() => {
    let active = true;
    modelService
      .getModels()
      .then((res) => {
        if (!active) return;
        setModels(res.models);
        setModelsTrained(res.models_trained);
      })
      .catch(() => {
        if (!active) return;
        setModels([]);
        setModelsTrained(false);
      });

    flowerService
      .getAll()
      .then((res) => {
        if (!active) return;
        setSampleFlowers(res.flowers.slice(0, 6));
      })
      .catch(() => {
        if (!active) return;
        setSampleFlowers([]);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (reducedMotion || !heroRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 32,
        opacity: 0,
        duration: 0.9,
        stagger: 0.12,
        ease: 'power3.out',
      });

      gsap.to('.hero-glow-orb', {
        yPercent: 18,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }, heroRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div className="relative overflow-hidden bg-obsidian">
      {/* SECTION 2: CINEMATIC 3D FLOWER HERO */}
      <section
        ref={heroRef}
        className="relative flex min-h-screen items-center pt-20 pb-16"
      >
        {/* Atmospheric gradients & subtle botanical grid */}
        <div className="botanical-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="hero-glow-orb pointer-events-none absolute -top-32 left-1/2 h-[640px] w-[640px] -translate-x-1/2 rounded-full bg-emerald-500/15 blur-[130px]" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-[420px] w-[420px] rounded-full bg-gold-soft/10 blur-[140px]" />

        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <div className="hero-stagger inline-flex items-center gap-2 rounded-full border border-gold-soft/30 bg-forest-900/70 px-4 py-1.5 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-gold-bright" />
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-gold-soft">
                Botanical Vision Laboratory
              </span>
            </div>

            <h1 className="hero-stagger mt-6 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-ivory sm:text-6xl lg:text-[4.25rem]">
              Discover Nature Through{' '}
              <span className="text-gradient-gold italic">Artificial Intelligence</span>
            </h1>

            <p className="hero-stagger mt-6 max-w-xl text-base leading-relaxed text-ivory/75 sm:text-lg">
              An intelligent deep learning platform that recognizes flower species through
              advanced computer vision and transfer learning.
            </p>

            <div className="hero-stagger mt-9 flex flex-wrap items-center gap-4">
              <MagneticButton
                onClick={() => navigate('/models')}
                className="group inline-flex items-center gap-2.5 rounded-full border border-emerald-400/35 bg-forest-800/80 px-6 py-3.5 text-sm font-semibold text-ivory shadow-emerald backdrop-blur-md transition hover:border-emerald-300 hover:bg-forest-700"
              >
                Explore AI
                <ArrowRight className="h-4 w-4 text-emerald-300 transition-transform group-hover:translate-x-1" />
              </MagneticButton>

              <MagneticButton
                onClick={() => navigate('/recognize')}
                className="group inline-flex items-center gap-2.5 rounded-full border border-gold-soft/60 bg-gradient-to-r from-emerald-500 to-emerald-700 px-7 py-3.5 text-sm font-semibold text-obsidian shadow-gold transition hover:brightness-110"
              >
                <Flower2 className="h-4 w-4" />
                Try Flower Recognition
              </MagneticButton>
            </div>

            <div className="hero-stagger mt-12 grid grid-cols-3 gap-6 border-t border-emerald-500/15 pt-7">
              <div>
                <p className="font-display text-3xl font-semibold text-gold-bright">
                  <AnimatedCounter value={102} />
                </p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-ivory/55">
                  Oxford Species
                </p>
              </div>
              <div>
                <p className="font-display text-3xl font-semibold text-emerald-300">
                  <AnimatedCounter value={3} />
                </p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-ivory/55">
                  CNN Backbones
                </p>
              </div>
              <div>
                <p className="font-display text-3xl font-semibold text-ivory">Grad-CAM</p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-ivory/55">
                  Explainable AI
                </p>
              </div>
            </div>
          </div>

          <div className="relative h-[420px] sm:h-[520px] lg:col-span-6 lg:h-[620px]">
            <div className="pointer-events-none absolute inset-6 rounded-full border border-emerald-400/15 bg-gradient-to-b from-emerald-500/10 via-transparent to-gold-soft/5 blur-xl" />
            <BotanicalFlowerScene />
            <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-emerald-400/20 bg-obsidian/70 px-4 py-1.5 font-mono text-[11px] text-emerald-300/80 backdrop-blur-md">
              Interactive 3D Botanical Specimen · Move cursor to inspect
            </div>
          </div>
        </div>

        <a
          href="#project-intro"
          aria-label="Scroll to project introduction"
          className="absolute bottom-6 left-1/2 -translate-x-1/2 text-ivory/50 transition hover:text-gold-soft"
        >
          <ChevronDown className="h-6 w-6 animate-bounce" />
        </a>
      </section>

      {/* SECTION 3: PROJECT INTRODUCTION */}
      <section id="project-intro" className="relative border-t border-emerald-500/10 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-gold-soft">
                01 / Research Overview
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold text-ivory sm:text-5xl">
                Fine-Grained Botanical Classification at Research Precision
              </h2>
            </div>
            <div className="glass-panel rounded-3xl p-8 lg:col-span-7">
              <p className="text-base leading-relaxed text-ivory/80">
                Distinguishing closely related flower cultivars poses a classic fine-grained
                visual recognition challenge: inter-class petal similarities and intra-class
                variations in lighting, bloom stage, and viewpoint. This MCA final-year platform
                combines <span className="text-emerald-300">Transfer Learning</span>,{' '}
                <span className="text-gold-soft">Gradient-weighted Class Activation Mapping</span>,
                and a persistent <span className="text-emerald-300">Flask + MySQL</span>{' '}
                infrastructure to turn deep vision models into an auditable scientific instrument.
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* SECTION 4: ABOUT THE AI TECHNOLOGY */}
      <section className="relative py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-emerald-400">
              02 / Transfer Learning & Fine-Tuning
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold text-ivory sm:text-4xl">
              Two-Stage Convolutional Intelligence
            </h2>
          </ScrollReveal>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Layers,
                title: 'ImageNet Feature Transfer',
                body: 'Frozen convolutional stems retain universal edge, texture, and botanical color-gradient filters trained on 1.2M images.',
              },
              {
                icon: Microscope,
                title: 'Selective Layer Unfreezing',
                body: 'Upper residual and inception blocks are fine-tuned with cosine/plateau learning rate decay and early stopping to prevent overfitting.',
              },
              {
                icon: ShieldCheck,
                title: 'Zero Data-Leakage Splits',
                body: 'Strict separation of training, validation, and held-out test partitions ensures every accuracy and F1 score is empirically honest.',
              },
            ].map((item, idx) => (
              <ScrollReveal key={item.title} delay={idx * 0.08}>
                <TiltCard className="glass-panel h-full rounded-2xl p-7 transition hover:border-emerald-400/35">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/10 text-emerald-300">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 font-display text-2xl font-semibold text-ivory">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ivory/70">{item.body}</p>
                </TiltCard>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5: HOW FLOWER RECOGNITION WORKS */}
      <section className="relative border-t border-emerald-500/10 bg-forest-950/40 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-gold-soft">
              03 / Inference Pipeline
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold text-ivory sm:text-4xl">
              From Specimen Upload to Explained Species
            </h2>
          </ScrollReveal>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PIPELINE_STEPS.map((item, idx) => (
              <ScrollReveal key={item.step} delay={idx * 0.08}>
                <div className="glass-panel relative h-full rounded-2xl p-6">
                  <span className="font-mono text-xs text-gold-soft">{item.step}</span>
                  <div className="mt-4 flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-ivory">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ivory/65">{item.description}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: SUPPORTED FLOWER CATEGORIES */}
      <section className="relative py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-emerald-400">
                04 / Oxford 102 Taxonomy
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold text-ivory sm:text-4xl">
                Supported Botanical Categories
              </h2>
            </div>
            <Link
              to="/flowers"
              className="inline-flex items-center gap-2 text-sm font-medium text-gold-soft transition hover:text-gold-bright"
            >
              Open Full Botanical Atlas
              <ArrowRight className="h-4 w-4" />
            </Link>
          </ScrollReveal>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {BOTANICAL_FAMILIES.map((fam, idx) => (
              <ScrollReveal key={fam.name} delay={idx * 0.07}>
                <div className="glass-panel-gold h-full rounded-2xl p-6">
                  <p className="font-mono text-xs uppercase tracking-wider text-gold-soft">
                    Family
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-ivory">
                    {fam.name}
                  </h3>
                  <p className="mt-3 text-xs text-emerald-300/90">{fam.examples}</p>
                  <p className="mt-3 text-sm text-ivory/65">{fam.trait}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>

          {sampleFlowers.length > 0 && (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sampleFlowers.map((fl) => (
                <Link
                  key={fl.id}
                  to={`/flowers?highlight=${fl.id}`}
                  className="glass-panel flex items-center justify-between rounded-xl px-5 py-4 transition hover:border-emerald-400/40"
                >
                  <div>
                    <p className="font-medium text-ivory">{fl.common_name}</p>
                    <p className="text-xs italic text-gold-soft/85">{fl.scientific_name}</p>
                  </div>
                  <span className="rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-300">
                    {fl.category}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 7: DEEP LEARNING MODEL OVERVIEW */}
      <section className="relative border-t border-emerald-500/10 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-gold-soft">
              05 / Neural Architectures
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold text-ivory sm:text-4xl">
              Three Competing Transfer Learning Backbones
            </h2>
          </ScrollReveal>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {MODEL_ARCHITECTURES.map((arch, idx) => (
              <ScrollReveal key={arch.name} delay={idx * 0.08}>
                <TiltCard className="glass-panel flex h-full flex-col justify-between rounded-2xl p-7">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full border border-gold-soft/30 bg-gold-soft/10 px-3 py-1 font-mono text-[11px] text-gold-bright">
                        {arch.badge}
                      </span>
                      <span className="font-mono text-xs text-ivory/50">{arch.input}</span>
                    </div>
                    <h3 className="mt-5 font-display text-3xl font-semibold text-ivory">
                      {arch.name}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-ivory/70">
                      {arch.strength}
                    </p>
                  </div>
                  <Link
                    to="/models"
                    className="mt-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300 transition hover:text-gold-soft"
                  >
                    Inspect Evaluation Metrics
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </TiltCard>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 8: MODEL PERFORMANCE PREVIEW (LIVE FROM BACKEND ONLY) */}
      <section className="relative bg-forest-950/40 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-emerald-400">
                06 / Empirical Benchmarks
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold text-ivory sm:text-4xl">
                Verified Evaluation Telemetry
              </h2>
            </div>
            <Link
              to="/models"
              className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              Open Comparison Dashboard
            </Link>
          </ScrollReveal>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {models.length > 0 ? (
              models.map((m) => (
                <div key={m.model_name} className="glass-panel rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-2xl font-semibold text-ivory">
                      {m.model_name}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] ${
                        m.status === 'trained'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {m.status === 'trained' ? 'Trained' : 'Unavailable'}
                    </span>
                  </div>
                  {m.status === 'trained' && m.accuracy !== null ? (
                    <div className="mt-6 grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-ivory/50">Test Accuracy</p>
                        <p className="font-mono text-2xl font-semibold text-gold-bright">
                          {(m.accuracy * 100).toFixed(2)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-ivory/50">Macro F1</p>
                        <p className="font-mono text-2xl font-semibold text-emerald-300">
                          {m.f1_score !== null ? (m.f1_score * 100).toFixed(2) + '%' : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-ivory/50">Inference</p>
                        <p className="font-mono text-sm text-ivory/85">
                          {m.inference_time_ms !== null ? `${m.inference_time_ms.toFixed(1)} ms` : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-ivory/50">Best Model</p>
                        <p className="font-mono text-sm text-ivory/85">
                          {m.is_best_model ? 'Selected' : 'Candidate'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-5 text-sm text-ivory/60">
                      Model weights have not yet been trained/evaluated on this server. No
                      synthetic metrics are displayed.
                    </p>
                  )}
                </div>
              ))
            ) : (
              <div className="glass-panel col-span-full rounded-2xl p-8 text-center">
                <p className="text-sm text-ivory/75">
                  {modelsTrained
                    ? 'Loading verified model metrics...'
                    : 'Connect the Flask API and run the Oxford 102 training/evaluation pipeline to populate live benchmark figures here.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 9: EXPLAINABLE AI INTRODUCTION */}
      <section className="relative border-t border-emerald-500/10 py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <ScrollReveal className="lg:col-span-6">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-gold-soft">
              07 / Transparent Decisions
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold text-ivory sm:text-4xl">
              See What the Neural Network Sees with Grad-CAM
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ivory/75">
              Black-box confidence scores are not enough for botanical science. Using
              Gradient-weighted Class Activation Mapping on the final convolutional block,
              FloraVision computes spatial importance heatmaps showing whether the model
              attended to petals, pistils, or background foliage.
            </p>
            <div className="mt-7">
              <Link
                to="/explainable-ai"
                className="inline-flex items-center gap-2 rounded-full border border-gold-soft/45 bg-gold-soft/10 px-6 py-3 text-sm font-semibold text-gold-bright transition hover:bg-gold-soft/20"
              >
                Explore Explainable AI Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1} className="lg:col-span-6">
            <div className="glass-panel-gold rounded-3xl p-7">
              <div className="grid grid-cols-3 gap-4 text-center">
                {['Original Specimen', 'Activation Heatmap', 'Blended Overlay'].map(
                  (label, i) => (
                    <div
                      key={label}
                      className="rounded-xl border border-emerald-400/20 bg-obsidian/70 p-4"
                    >
                      <div
                        className={`mx-auto h-24 w-full rounded-lg ${
                          i === 0
                            ? 'bg-gradient-to-br from-emerald-900/60 to-forest-950'
                            : i === 1
                            ? 'bg-gradient-to-tr from-blue-950 via-emerald-600/40 to-amber-400/70'
                            : 'bg-gradient-to-tr from-emerald-950 via-emerald-500/35 to-gold-soft/60'
                        }`}
                      />
                      <p className="mt-3 font-mono text-[11px] text-ivory/75">{label}</p>
                    </div>
                  )
                )}
              </div>
              <p className="mt-5 text-xs leading-relaxed text-ivory/65">
                Upload any flower image in the Recognition Workspace to compute a genuine
                per-prediction Grad-CAM tensor overlay directly from the active Keras model.
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* SECTION 10: PROJECT FEATURES */}
      <section className="relative bg-forest-950/35 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-emerald-400">
              08 / Platform Capabilities
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold text-ivory sm:text-4xl">
              Engineered for End-to-End Scientific Rigor
            </h2>
          </ScrollReveal>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Cpu,
                title: 'Real TensorFlow Inference',
                text: 'Direct Flask-to-Keras inference returning top-5 predictions and exact softmax probabilities.',
              },
              {
                icon: Eye,
                title: 'Grad-CAM Explanations',
                text: 'Generates original, heatmap, and blended attention overlays with peak activation statistics.',
              },
              {
                icon: Database,
                title: 'MySQL Relational Storage',
                text: '5 normalized tables tracking users, species, predictions, top-5 details, and model evaluations.',
              },
              {
                icon: ShieldCheck,
                title: 'JWT & Role-Based Security',
                text: 'PBKDF2/Werkzeug password hashing, signed tokens, and isolated User vs Admin dashboards.',
              },
              {
                icon: Flower2,
                title: 'Botanical Knowledge Atlas',
                text: 'Searchable species encyclopedia linking scientific taxonomy, origin, and bloom seasons.',
              },
              {
                icon: Sparkles,
                title: 'Responsive 3D & Motion',
                text: 'Hardware-friendly Three.js rendering paired with prefers-reduced-motion accessibility.',
              },
            ].map((feat, idx) => (
              <ScrollReveal key={feat.title} delay={idx * 0.05}>
                <div className="glass-panel h-full rounded-2xl p-6">
                  <feat.icon className="h-5 w-5 text-gold-soft" />
                  <h3 className="mt-4 text-lg font-semibold text-ivory">{feat.title}</h3>
                  <p className="mt-2 text-sm text-ivory/65">{feat.text}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 11: CALL TO ACTION */}
      <section className="relative py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="glass-panel-gold relative overflow-hidden rounded-3xl px-8 py-14 text-center sm:px-14">
              <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-emerald-500/20 blur-3xl" />
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-gold-soft">
                Ready for Classification
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold text-ivory sm:text-5xl">
                Analyze a Botanical Specimen Now
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ivory/75 sm:text-base">
                Upload a photograph to run live deep learning classification, inspect top-5
                candidate species, and visualize Grad-CAM neural attention.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <MagneticButton
                  onClick={() => navigate('/recognize')}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-700 px-7 py-3.5 text-sm font-semibold text-obsidian shadow-emerald transition hover:brightness-110"
                >
                  Launch Recognition Studio
                  <ArrowRight className="h-4 w-4" />
                </MagneticButton>
                <MagneticButton
                  onClick={() => navigate('/auth')}
                  className="inline-flex items-center gap-2 rounded-full border border-gold-soft/45 px-7 py-3.5 text-sm font-semibold text-gold-bright transition hover:bg-gold-soft/10"
                >
                  Create Research Account
                </MagneticButton>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
};
