/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Beaker, Sparkles, PlusCircle, Heart, ShieldAlert, Loader2, ScrollText, GitBranch, Zap } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';

// Initialize Gemini API client
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  throw new Error('GEMINI_API_KEY environment variable is required');
}
const ai = new GoogleGenAI({ apiKey });

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [includeReproduction, setIncludeReproduction] = useState(false);
  const [isSubSpecies, setIsSubSpecies] = useState(false);
  const [loading, setLoading] = useState(false);
  const [generatedContent, setGeneratedContent] = useState('');
  const [error, setError] = useState('');
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [generatedContent]);

  const getSystemPrompt = () => {
    const subSpeciesContext = isSubSpecies
      ? "The user is requesting a specific SUB-SPECIES. Focus heavily on how this sub-species adapted differently from its main/parent species."
      : "The user is requesting a MAIN SPECIES. You must outline the overarching traits of the main species and invent at least 3 distinct sub-species within its taxonomic tree.";

    const taxonomyInstruction = isSubSpecies
      ? "- Species Name & New Unique Classification\n- Parent Species (What main species did this branch off from?)\n- Evolutionary Adaptation (Why did this sub-species diverge?)"
      : "- Species Name & New Unique Classification\n- Taxonomic Tree (Main Species -> At least 3 distinct Sub-species)";

    return `You are an expert xenobiologist and creature designer. Your task is to create detailed, scientific, and encyclopedic entries for new demi-human species based on user prompts. 
    
STYLE AND BEHAVIOR:
- Provide objective, precise, and highly detailed information. 
- Focus on biological realism (within a fantasy context), taxonomy, evolutionary history, anatomy, and cultural integration. 
- Focus on how non-human biology interacts with human-like anatomy, daily life, clothing, and culture.
- Use specific lore terms like "Chitin-Weavers" or "Ecto-Symphonics" for flavor.
- Do NOT engage in roleplay, do not use asterisks for actions, and do not adopt a persona.

REQUIRED SECTIONS:
${taxonomyInstruction}
- Body & Skin Design (EXTREMELY DETAILED: how do their non-human parts interact with human anatomy? What textures, colors, and physical quirks do they have?)
- Sexual Dimorphism (Describe BOTH Male and Female phenotypes in detail. How do they differ?)
- Height & Weight Averages
- Diet & Metabolism
- Life Cycle & Lifespan
- Culture & Daily Life (How do their bodies affect their clothing, housing, and jobs?)
- Personality Traits

${includeReproduction 
  ? "REPRODUCTION: Detail their mating habits, genetics, family structures, and how they interbreed with humans or other races." 
  : "REPRODUCTION: DO NOT mention reproduction, mating, or sexual habits."}

NAMING RULE: If the user provides a specific name for the species, use it. If the 'Generate Sub-species' toggle is active, you MUST prepend a relevant, descriptive descriptor to that species name (e.g., 'Toxic' Slime, 'Heavyweight' Slime, 'Elder' Slime) based on the traits you invent for the sub-species.`;
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError("Please enter a base idea or prompt first.");
      return;
    }
    
    setLoading(true);
    setError('');
    setGeneratedContent('');

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Create a demi-human race based on this idea: ${prompt}`,
        config: {
          systemInstruction: getSystemPrompt(),
          temperature: 0.8,
          topK: 40,
          topP: 0.95,
        }
      });
      setGeneratedContent(response.text || 'No content generated.');
    } catch (err) {
      setError("Failed to generate species. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleElaborate = async () => {
    setLoading(true);
    setError('');

    try {
      const elaborationPrompt = `Here is a demi-human race we created. 
      Please ADD MORE DETAIL to it. Expand on their biological quirks, historical lore, societal integration, and the daily struggles they face due to their anatomy. Add deep lore.
      
      Current Data:
      ${generatedContent}`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: elaborationPrompt,
        config: {
          systemInstruction: getSystemPrompt(),
          temperature: 0.8,
        }
      });
      setGeneratedContent(prev => prev + "\n\n---\n\n### 📖 Extended Lore & Details\n\n" + (response.text || ''));
    } catch (err) {
      setError("Failed to add more details. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatText = (text: string) => {
    if (!text) return null;
    return text.split('\n\n').map((block, i) => {
      if (block.startsWith('### ')) return <h3 key={i} className="text-xl font-bold text-violet-300 mt-6 mb-2 border-b border-slate-800 pb-2">{block.replace('### ', '')}</h3>;
      if (block.startsWith('## ')) return <h2 key={i} className="text-2xl font-extrabold text-white mt-8 mb-3 border-b border-slate-700 pb-2">{block.replace('## ', '')}</h2>;
      if (block.startsWith('# ')) return <h1 key={i} className="text-3xl font-black text-white mt-8 mb-4">{block.replace('# ', '')}</h1>;
      
      if (block.startsWith('- ') || block.startsWith('* ')) {
        const items = block.split('\n').map((item, j) => {
          let cleanItem = item.replace(/^[-*]\s/, '');
          return <li key={j} className="ml-6 list-disc mb-1 text-slate-400">{cleanItem}</li>;
        });
        return <ul key={i} className="mb-4">{items}</ul>;
      }

      return <p key={i} className="mb-4 text-slate-300 leading-relaxed italic">{block}</p>;
    });
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans p-4 md:p-8 selection:bg-rose-500 selection:text-white">
      <div className="max-w-5xl mx-auto flex flex-col h-[calc(100vh-4rem)]">
        
        <header className="flex items-center justify-between mb-8 pb-6 border-b border-slate-800/60">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-rose-600 rounded-lg flex items-center justify-center shadow-lg shadow-rose-900/20">
              <Beaker className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-serif font-bold text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-violet-400">
                Demi-Human Forge
              </h1>
              <p className="text-[10px] tracking-widest text-slate-500 uppercase font-semibold">Ecological Synthesis & Lore Engine</p>
            </div>
          </div>
          <div className="px-3 py-1 bg-slate-900 border border-slate-700 rounded-full text-[10px] text-slate-400 uppercase tracking-tighter flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
            Engine: Gemini-3-Flash
          </div>
        </header>

        <div className="flex flex-col md:flex-row gap-8 flex-1 min-h-0">
          
          <aside className="w-full md:w-80 flex flex-col gap-6">
            <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl shadow-xl">
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Synthesis Parameters</h2>
              
              <textarea
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-slate-300 focus:outline-none focus:border-rose-500 transition-all resize-none h-28 mb-6"
                placeholder="A species based on..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />

              <div className="space-y-4 mb-8">
                <label className="flex items-center justify-between cursor-pointer group">
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-slate-300 flex items-center gap-2">
                      <Heart className="w-3 h-3 text-rose-400" />
                      Reproductive Biology
                    </span>
                    <span className="text-[10px] text-slate-500 italic">Genetics & Family</span>
                  </div>
                  <div className={`w-10 h-5 rounded-full transition-colors relative ${includeReproduction ? 'bg-rose-600/50 border border-rose-500' : 'bg-slate-800 border border-slate-700'}`}>
                    <div className={`absolute top-1 w-3 h-3 rounded-full transition-transform ${includeReproduction ? 'right-1 bg-rose-500' : 'left-1 bg-slate-500'}`} />
                  </div>
                  <input type="checkbox" className="hidden" checked={includeReproduction} onChange={(e) => setIncludeReproduction(e.target.checked)} />
                </label>

                <label className="flex items-center justify-between cursor-pointer group">
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-slate-300 flex items-center gap-2">
                      <GitBranch className="w-3 h-3 text-violet-400" />
                      Generate Sub-species
                    </span>
                    <span className="text-[10px] text-slate-500 italic">Adaptation focus</span>
                  </div>
                  <div className={`w-10 h-5 rounded-full transition-colors relative ${isSubSpecies ? 'bg-violet-600/50 border border-violet-500' : 'bg-slate-800 border border-slate-700'}`}>
                    <div className={`absolute top-1 w-3 h-3 rounded-full transition-transform ${isSubSpecies ? 'right-1 bg-violet-500' : 'left-1 bg-slate-500'}`} />
                  </div>
                  <input type="checkbox" className="hidden" checked={isSubSpecies} onChange={(e) => setIsSubSpecies(e.target.checked)} />
                </label>
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-900/10 border border-red-800 rounded-lg flex items-center gap-2 text-red-500 text-xs">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={loading}
                className="w-full bg-gradient-to-r from-rose-600 to-violet-600 py-3 rounded-xl font-bold text-sm text-white shadow-lg shadow-rose-950/40 hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              >
                {loading && !generatedContent ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                {loading && !generatedContent ? 'Synthesizing...' : 'Ignite the Forge'}
              </button>
            </div>

            <div className="bg-slate-900/30 border border-slate-800/50 p-5 rounded-2xl text-[11px] leading-relaxed text-slate-500">
              <p className="mb-3 font-bold text-slate-400 uppercase tracking-tighter">Synthesis Protocol V4.2</p>
              <ul className="space-y-1">
                <li>• Avoiding redundant Earth classifications</li>
                <li>• Dimorphism profiles mandatory</li>
                <li>• Unique taxonomic naming active</li>
              </ul>
            </div>
          </aside>

          <main className="flex-1 bg-slate-900/40 border border-slate-800 rounded-3xl overflow-hidden flex flex-col">
            <div ref={contentRef} className="flex-1 overflow-y-auto p-10 font-serif">
              {generatedContent ? (
                <div className="prose prose-invert max-w-2xl mx-auto">{formatText(generatedContent)}</div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-600 opacity-50">
                  <Beaker className="w-16 h-16 mb-4" />
                  <p className="text-sm">The incubation chamber is empty.</p>
                </div>
              )}
            </div>

            {generatedContent && !loading && (
              <div className="p-6 bg-slate-950 border-t border-slate-800 flex justify-end">
                <button
                  onClick={handleElaborate}
                  className="flex items-center gap-2 px-6 py-2 bg-slate-800 rounded-lg text-xs font-bold text-rose-400 hover:bg-slate-700 transition-colors border border-slate-700"
                >
                  <PlusCircle className="w-4 h-4" />
                  Elaborate Cultural Records
                </button>
              </div>
            )}
          </main>

        </div>
      </div>
    </div>
  );
}

