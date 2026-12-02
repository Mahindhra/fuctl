import React from 'react';
import { Link } from 'react-router-dom';
import { Flower2, Cpu, Database, Eye } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-emerald-500/15 bg-obsidian/95 py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold-soft/40 bg-forest-900 text-gold-soft">
                <Flower2 className="h-5 w-5" />
              </div>
              <span className="font-display text-2xl font-semibold text-ivory">
                Flora<span className="text-gold-soft">Vision</span> AI
              </span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-ivory/65">
              AI-Powered Flower Species Classification Using Deep Learning and Transfer Learning.
              Built with TensorFlow/Keras (InceptionV3, MobileNetV2, EfficientNetB0), Grad-CAM
              explainability, Flask REST API, and MySQL persistence.
            </p>
          </div>

          <div>
            <h3 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ivory/70">
              <li>
                <Link to="/recognize" className="transition hover:text-emerald-300">
                  AI Flower Recognition
                </Link>
              </li>
              <li>
                <Link to="/models" className="transition hover:text-emerald-300">
                  Model Comparison
                </Link>
              </li>
              <li>
                <Link to="/explainable-ai" className="transition hover:text-emerald-300">
                  Explainable AI (Grad-CAM)
                </Link>
              </li>
              <li>
                <Link to="/flowers" className="transition hover:text-emerald-300">
                  Botanical Library
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
              Architecture
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ivory/70">
              <li className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-emerald-400" />
                TensorFlow Transfer Learning
              </li>
              <li className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-emerald-400" />
                Grad-CAM Visual Attribution
              </li>
              <li className="flex items-center gap-2">
                <Database className="h-4 w-4 text-emerald-400" />
                Flask + MySQL Persistence
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-emerald-500/10 pt-6 text-xs text-ivory/50 sm:flex-row">
          <p>MCA Final-Year Deep Learning Research Platform — Oxford 102 Flowers</p>
          <p className="font-mono">InceptionV3 · MobileNetV2 · EfficientNetB0</p>
        </div>
      </div>
    </footer>
  );
};
