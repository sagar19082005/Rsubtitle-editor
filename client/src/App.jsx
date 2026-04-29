import React, { useRef, useEffect } from 'react';
import { Upload, Download, RefreshCw, Type, Palette, AlignLeft, Edit3, Grid3X3, Wand2, Video, MousePointer2, LayoutTemplate, MessageSquareText } from 'lucide-react';
import Draggable from 'react-draggable';
import { useSubtitleState } from './hooks/useSubtitleState';
import WordByWordTyping from './WordByWordTyping';
import './index.css';

export default function App() {
  const videoRef = useRef(null);
  const subtitleListRef = useRef(null);
  const activeSubRef = useRef(null);
  const draggableSubRef = useRef(null);
  
  const state = useSubtitleState(videoRef);
  const {
    videoFile, videoUrl, subtitles, setSubtitles, loading,
    selectedSubIndex, setSelectedSubIndex,
    currentTime, setCurrentTime,
    isPlaying, setIsPlaying,
    customizationMode, setCustomizationMode,
    selectedWordIndex, setSelectedWordIndex,
    handleVideoUpload, handleGenerateSubtitles, handleExport,
    updateSelectedSubtitle, updateSelectedWordStyle, applyGlobalSettings
  } = state;

  const handleTimeUpdate = () => {
    if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
  };

  const activeSub = subtitles.find(s => currentTime >= s.start && currentTime < s.end);
  const previewSub = (customizationMode || !isPlaying) && selectedSubIndex !== null ? subtitles[selectedSubIndex] : activeSub;

  useEffect(() => {
    if (isPlaying && activeSubRef.current && subtitleListRef.current) {
      activeSubRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeSub?.id, isPlaying]);

  const onDragStop = (e, data) => {
    if (selectedSubIndex !== null) {
      updateSelectedSubtitle('xPx', data.x);
      updateSelectedSubtitle('yPx', data.y);
    }
  };

  const onWordDragStop = (wordIndex, e, data) => {
      setSelectedWordIndex(wordIndex);
      updateSelectedWordStyle('xPx', data.x, wordIndex);
      updateSelectedWordStyle('yPx', data.y, wordIndex);
  };
  return (
    <div className="h-screen w-screen bg-[#0a0a0b] text-slate-200 font-sans overflow-hidden flex flex-col relative selection:bg-indigo-500/30">
      {/* Background structural glow */}
      <div className="absolute top-0 inset-x-0 h-[600px] bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(99,102,241,0.12),rgba(255,255,255,0))] pointer-events-none z-0" />

      {/* Top Navigation Bar */}
      <header className="h-16 shrink-0 border-b border-white/[0.06] bg-black/40 backdrop-blur-xl flex items-center justify-between px-6 z-10 relative">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shadow-[0_0_15px_rgba(99,102,241,0.4)]">
            <LayoutTemplate size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-tight">Subtitle<span className="text-indigo-400">Studio</span></h1>
          </div>
        </div>

        {customizationMode && (
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 text-rose-400 px-4 py-1.5 rounded-full text-xs font-bold animate-pulse shadow-[0_0_15px_rgba(244,63,94,0.15)]">
            <Grid3X3 size={14} />
            WORD STUDIO ACTIVE
          </div>
        )}

        <div className="flex items-center gap-3">
          <label className="cursor-pointer bg-white/5 hover:bg-white/10 active:bg-white/5 border border-white/10 px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-all relative overflow-hidden group">
            <div className="absolute inset-0 w-8 bg-white/[0.03] group-hover:translate-x-20 transition-transform duration-500 skew-x-12" />
            <Video size={16} className="text-slate-400 group-hover:text-white transition-colors" />
            <span className="text-slate-300 group-hover:text-white transition-colors">{videoFile ? videoFile.name.substring(0, 16) + '...' : 'Open Video'}</span>
            <input type="file" accept="video/*" className="hidden" onChange={handleVideoUpload} />
          </label>

          <button 
            onClick={handleGenerateSubtitles}
            disabled={!videoFile || loading}
            className="bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-50 disabled:bg-indigo-600 disabled:cursor-not-allowed border border-indigo-500/50 px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold transition-all shadow-[0_0_12px_rgba(99,102,241,0.3)] text-white"
          >
            {loading ? <RefreshCw className="animate-spin" size={16} /> : <Wand2 size={16} />}
            Generate
          </button>
          
          <div className="w-px h-6 bg-white/10 mx-1" />

          <button 
            onClick={handleExport}
            disabled={subtitles.length === 0 || loading}
            className="bg-white hover:bg-slate-100 active:bg-slate-200 text-neutral-900 disabled:opacity-50 disabled:bg-white disabled:cursor-not-allowed px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold transition-all shadow-sm"
          >
            <Download size={16} />
            Export Render
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 flex overflow-hidden z-10">
        
        {/* Left Sidebar: Timeline */}
        <aside className="w-80 shrink-0 border-r border-white/[0.06] bg-black/20 flex flex-col backdrop-blur-md">
          <div className="p-4 border-b border-white/[0.04] flex items-center gap-2 bg-white/[0.01]">
            <MessageSquareText size={16} className="text-indigo-400" />
            <h2 className="text-sm font-bold text-slate-200">Captions</h2>
            <span className="ml-auto text-[10px] font-mono font-medium bg-white/10 px-2 py-0.5 rounded text-slate-400">
              {subtitles.length}
            </span>
          </div>
          
          <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar" ref={subtitleListRef}>
            {subtitles.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-500 p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full border border-white/5 bg-white/5 flex items-center justify-center">
                  <Type size={20} className="opacity-40" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-300">No Captions Yet</p>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">Open a video file and hit Generate to transcribe audio automatically.</p>
                </div>
              </div>
            ) : (
              subtitles.map((sub, index) => {
                  const isActive = (currentTime >= sub.start && currentTime < sub.end);
                  const isSelected = selectedSubIndex === index;
                
                return (
                  <div 
                    key={index}
                    ref={isActive ? activeSubRef : null}
                    onClick={() => {
                      setSelectedSubIndex(index);
                      setSelectedWordIndex(0);
                      setCustomizationMode(false);
                      if (videoRef.current) {
                        videoRef.current.currentTime = sub.start;
                        setCurrentTime(sub.start);
                      }
                    }}
                    className={`p-3 rounded-xl cursor-pointer transition-all border group ${
                      isSelected 
                        ? 'bg-indigo-500/[0.08] border-indigo-500/30 shadow-[0_0_15px_rgba(99,102,241,0.05)] text-white' 
                        : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.04] hover:border-white/10 text-slate-400'
                    } ${isActive ? 'border-l-[3px] border-l-emerald-400' : ''}`}
                  >
                    <div className="flex justify-between items-center mb-1.5">
                      <span className={`text-[10px] font-mono font-medium tracking-wide ${isSelected ? 'text-indigo-300' : 'text-slate-500'}`}>
                        {sub.start.toFixed(1)}s - {sub.end.toFixed(1)}s
                      </span>
                      {isActive && <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />}
                    </div>
                    <p className={`text-[13px] leading-relaxed ${sub.fontWeight === 'bold' ? 'font-bold' : ''} ${isSelected ? 'text-slate-100' : 'text-slate-400 group-hover:text-slate-300'} transition-colors`}>
                      {sub.text}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Center: Video Player Canvas */}
        <section className="flex-1 min-w-0 flex flex-col p-8 overflow-hidden bg-black/10 relative items-center justify-center">
           <div className={`relative h-full aspect-[9/16] w-auto max-w-full rounded-xl overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.5)] border border-white/10 flex items-center justify-center ${!videoUrl ? 'bg-white/[0.02] border-dashed border-white/20' : 'bg-black'}`}>
             {videoUrl ? (
               <>
                 <video
                   ref={videoRef}
                   src={videoUrl}
                   className="w-full h-full object-contain focus:outline-none"
                   controls
                   onTimeUpdate={handleTimeUpdate}
                   onPlay={() => setIsPlaying(true)}
                   onPause={() => setIsPlaying(false)}
                 />
                 
                 {/* Subtitle Overlay Canvas */}
                 {previewSub && (
                   <div className="absolute inset-0 pointer-events-none overflow-hidden">
                     {previewSub.type === 'full' || (!isPlaying && previewSub.type === 'typing-word') ? (
                          <div className="absolute inset-0 pointer-events-none flex justify-center items-end pb-[15%]">
                            <Draggable nodeRef={draggableSubRef} position={{x: previewSub.xPx || 0, y: previewSub.yPx || 0}} onStop={onDragStop} disabled={customizationMode}>
                               <div 
                                 ref={draggableSubRef}
                                 className={`px-5 py-2.5 rounded-lg transition-transform ${customizationMode ? 'pointer-events-none' : 'pointer-events-auto cursor-grab active:cursor-grabbing hover:scale-105'} text-center w-max max-w-[95%] leading-tight pointer-events-auto`}
                                 style={{
                               fontFamily: previewSub.fontFamily,
                               fontSize: `${previewSub.fontSize || 36}px`,
                               color: previewSub.color,
                               backgroundColor: `rgba(${parseInt((previewSub.backgroundColor||'#000').slice(1,3), 16) || 0}, ${parseInt((previewSub.backgroundColor||'#000').slice(3,5), 16) || 0}, ${parseInt((previewSub.backgroundColor||'#000').slice(5,7), 16) || 0}, ${(previewSub.backgroundOpacity || 60) / 100})`,
                               fontWeight: previewSub.fontWeight || 'normal'
                             }}
                           >
                             {previewSub.text}
                           </div>
                        </Draggable>
                        </div>
                     ) : (
                         <div className="absolute inset-0 pointer-events-none">
                          <WordByWordTyping
                             segment={previewSub}
                             videoCurrentTime={currentTime}
                             segmentDefaultStyle={previewSub}
                             enableInteraction={customizationMode}
                             isPlaying={isPlaying}
                             selectedWordIndex={selectedWordIndex}
                             onWordClick={(idx) => {
                                 if (customizationMode) {
                                     setSelectedSubIndex(previewSub.id);
                                     setSelectedWordIndex(idx);
                                 }
                             }}
                             showActiveAnimation={!customizationMode}
                             draggableMode={customizationMode}
                             onWordDragStop={onWordDragStop}                               onDragStop={onDragStop}                          />
                       </div>
                     )}
                   </div>
                 )}
               </>
             ) : (
               <div className="flex flex-col items-center text-center max-w-sm">
                 <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
                   <Upload size={24} className="text-slate-400" />
                 </div>
                 <h3 className="text-lg font-bold text-white">Empty Canvas</h3>
                 <p className="text-sm text-slate-400 mt-2">Upload a video to start the transcription and styling process.</p>
               </div>
             )}
           </div>
        </section>

        {/* Right Sidebar: Inspector */}
        <aside className="w-[340px] shrink-0 border-l border-white/[0.06] bg-black/20 backdrop-blur-md flex flex-col overflow-hidden">
          <div className="p-4 border-b border-white/[0.04] bg-white/[0.01]">
             <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
               <Palette size={16} className="text-indigo-400" /> Style Inspector
             </h2>
          </div>
          
          <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar">
            {selectedSubIndex === null ? (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-50 space-y-3">
                 <MousePointer2 size={32} className="text-slate-600 mb-2" />
                 <p className="text-sm font-semibold text-slate-300">No Selection</p>
                 <p className="text-xs text-slate-400 px-6 leading-relaxed">Select a caption from the timeline to edit its properties.</p>
              </div>
            ) : (
              <div className="space-y-6 animate-in fade-in duration-300">
                
                {/* Segmented Mode Control */}
                <div className="flex bg-black/40 p-1 rounded-lg border border-white/5 shadow-inner">
                   <button 
                      onClick={() => setCustomizationMode(false)}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${!customizationMode ? 'bg-white/10 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
                   >
                     Segment Options
                   </button>
                   <button 
                      onClick={() => {
                          setCustomizationMode(true);
                          if (selectedWordIndex === null) setSelectedWordIndex(0);
                          if (videoRef.current) {
                              videoRef.current.pause();
                              setIsPlaying(false);
                          }
                      }}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${customizationMode ? 'bg-indigo-500/20 text-indigo-400 shadow-[0_0_10px_rgba(99,102,241,0.2)] border border-indigo-500/20' : 'text-slate-400 hover:text-white'}`}
                   >
                     Word Editor
                   </button>
                </div>

                {!customizationMode ? (
                  /* Standard Mode */
                  <div className="space-y-5">
                    <div className="space-y-2">
                       <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><Edit3 size={12}/> Text Content</label>
                       <textarea
                         value={subtitles[selectedSubIndex].text}
                         onChange={(e) => updateSelectedSubtitle('text', e.target.value)}
                         className="w-full bg-black/40 border border-white/10 hover:border-white/20 focus:border-indigo-500 rounded-xl p-3 text-[13px] text-white outline-none transition-colors min-h-[90px] resize-none"
                       />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Animation</label>
                        <select
                          value={subtitles[selectedSubIndex].type || 'full'}
                          onChange={(e) => updateSelectedSubtitle('type', e.target.value)}
                          className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white outline-none focus:border-indigo-500 transition-colors"
                        >
                          <option value="full">Static Block</option>
                          <option value="typing-word">Typing Effect</option>
                          <option value="word-type">One Word at a Time</option>
                          <option value="word-studio">Word Highlight (Karaoke)</option>
                        </select>
                      </div>
                      
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Font Family</label>
                        <select
                          value={subtitles[selectedSubIndex].fontFamily || 'Inter'}
                          onChange={(e) => updateSelectedSubtitle('fontFamily', e.target.value)}
                          className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white outline-none focus:border-indigo-500 transition-colors"
                        >
                          <option value="Inter">Inter</option>
                          <option value="Arial">Arial</option>
                          <option value="Georgia">Georgia</option>
                          <option value="Verdana">Verdana</option>
                          <option value="Impact">Impact</option>
                        </select>
                      </div>
                    </div>

                    <div className="bg-white/[0.02] border border-white/5 p-3.5 rounded-xl space-y-3">
                      <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                         <label>Base Size</label>
                         <span className="text-indigo-400">{subtitles[selectedSubIndex].fontSize}px</span>
                      </div>
                      <input 
                        type="range" 
                        min="12" max="100"
                        value={subtitles[selectedSubIndex].fontSize}
                        onChange={(e) => updateSelectedSubtitle('fontSize', Number(e.target.value))}
                        className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                      />
                    </div>

                    <div className={`grid ${subtitles[selectedSubIndex].type === 'word-studio' ? 'grid-cols-3' : 'grid-cols-2'} gap-3`}>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Text Fill</label>
                        <div className="h-9 w-full rounded-lg overflow-hidden border border-white/10 p-0.5 bg-black/40 hover:border-white/20 transition-colors">
                           <input 
                             type="color" 
                             value={subtitles[selectedSubIndex].color || '#ffffff'}
                             onChange={(e) => updateSelectedSubtitle('color', e.target.value)}
                             className="w-full h-full cursor-pointer rounded-md border-0 bg-transparent p-0 block"
                           />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Box Fill</label>
                        <div className="h-9 w-full rounded-lg overflow-hidden border border-white/10 p-0.5 bg-black/40 hover:border-white/20 transition-colors">
                           <input 
                             type="color" 
                             value={subtitles[selectedSubIndex].backgroundColor || '#000000'}
                             onChange={(e) => updateSelectedSubtitle('backgroundColor', e.target.value)}
                             className="w-full h-full cursor-pointer rounded-md border-0 bg-transparent p-0 block"
                           />
                        </div>
                      </div>

                      {subtitles[selectedSubIndex].type === 'word-studio' && (
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Active Fill</label>
                          <div className="h-9 w-full rounded-lg overflow-hidden border border-emerald-500/30 p-0.5 bg-black/40 hover:border-emerald-400/50 transition-colors shadow-[0_0_10px_rgba(52,211,153,0.1)]">
                             <input 
                               type="color" 
                               value={subtitles[selectedSubIndex].activeColor || '#34d399'}
                               onChange={(e) => updateSelectedSubtitle('activeColor', e.target.value)}
                               className="w-full h-full cursor-pointer rounded-md border-0 bg-transparent p-0 block"
                             />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="bg-white/[0.02] border border-white/5 p-3.5 rounded-xl grid grid-cols-2 gap-4 items-center">
                      <label className="flex items-center gap-2 cursor-pointer w-fit group">
                        <div className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${subtitles[selectedSubIndex].fontWeight === 'bold' ? 'bg-indigo-500 border-indigo-500' : 'bg-black/40 border-white/20 group-hover:border-white/40'}`}>
                          {subtitles[selectedSubIndex].fontWeight === 'bold' && <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>}
                        </div>
                        <input
                          type="checkbox"
                          className="hidden"
                          checked={subtitles[selectedSubIndex].fontWeight === 'bold'}
                          onChange={(e) => updateSelectedSubtitle('fontWeight', e.target.checked ? 'bold' : 'normal')}
                        />
                        <span className="text-xs font-semibold text-slate-300">Bold Weight</span>
                      </label>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                           <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Bg Opacity</label>
                           <span className="text-[10px] font-mono text-indigo-400">{subtitles[selectedSubIndex].backgroundOpacity || 0}%</span>
                        </div>
                        <input 
                          type="range" min="0" max="100"
                          value={subtitles[selectedSubIndex].backgroundOpacity || 0}
                          onChange={(e) => updateSelectedSubtitle('backgroundOpacity', Number(e.target.value))}
                          className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="pt-2 flex flex-col gap-2">
                       <button
                         onClick={(e) => {
                           const btn = e.currentTarget;
                           const originalText = btn.innerText;
                           btn.innerText = "✓ Applied to Line";
                           btn.classList.add("bg-emerald-500/20", "text-emerald-400", "border-emerald-500/50");
                           setTimeout(() => {
                             btn.innerText = originalText;
                             btn.classList.remove("bg-emerald-500/20", "text-emerald-400", "border-emerald-500/50");
                           }, 2000);
                         }}
                         className="w-full py-2.5 bg-indigo-600/20 hover:bg-indigo-600/30 active:bg-indigo-600/40 border border-indigo-500/50 text-xs font-bold rounded-lg text-indigo-300 transition-all text-center"
                       >
                         Apply Settings to This Line Only
                       </button>
                       <button
                         onClick={(e) => {
                           applyGlobalSettings();
                           const btn = e.currentTarget;
                           const originalText = btn.innerText;
                           btn.innerText = "✓ Applied to Entire Video";
                           btn.classList.add("bg-emerald-500/20", "text-emerald-400", "border-emerald-500/50");
                           setTimeout(() => {
                             btn.innerText = originalText;
                             btn.classList.remove("bg-emerald-500/20", "text-emerald-400", "border-emerald-500/50");
                           }, 2000);
                         }}
                         className="w-full py-2.5 bg-white/[0.03] hover:bg-white/[0.06] active:bg-white/[0.02] border border-white/10 text-xs font-bold rounded-lg text-white transition-all text-center"
                       >
                         Apply Settings to Entire Video
                       </button>
                    </div>
                  </div>
                ) : (
                   /* Word Studio Mode */
                   <div className="space-y-5">
                     {(!subtitles[selectedSubIndex].type || subtitles[selectedSubIndex].type === 'full') ? (
                       <div className="bg-rose-500/[0.08] border border-rose-500/20 p-4 rounded-xl flex flex-col items-center text-center space-y-3">
                          <Grid3X3 size={24} className="text-rose-400 opacity-60" />
                          <p className="text-rose-300 text-xs font-medium">To edit individual words, this segment must use an animated mode.</p>
                          <button 
                             onClick={() => updateSelectedSubtitle('type', 'word-studio')}
                             className="px-4 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 rounded-lg text-xs font-bold transition-all w-full"
                          >
                            Convert to Word Highlight
                          </button>
                       </div>
                     ) : (
                       <div className="space-y-5">
                         
                         {selectedWordIndex !== null ? (
                           <div className="bg-black/30 border border-indigo-500/30 p-4 rounded-xl space-y-4">
                              <div className="flex flex-col items-center text-center mb-2">
                                <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest mb-1.5">Inspecting Word</span>
                                <div className="flex items-center justify-between w-full bg-white/5 border border-white/10 rounded-lg shadow-inner px-2 py-1.5">
                                  <button 
                                    onClick={(e) => {
                                      if (e.target) e.target.blur();
                                      const newIdx = Math.max(0, selectedWordIndex - 1);
                                      setSelectedWordIndex(newIdx);
                                      const wordStart = subtitles[selectedSubIndex].words?.[newIdx]?.start;
                                      if (wordStart !== undefined && videoRef.current) {
                                        videoRef.current.currentTime = wordStart;
                                        videoRef.current.pause();
                                        setIsPlaying(false);
                                        setCurrentTime(wordStart);
                                      }
                                    }}
                                    disabled={selectedWordIndex === 0}
                                    className="p-1 hover:bg-white/10 rounded text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                                  >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6"/></svg>
                                  </button>
                                  <span className="text-lg font-black text-white px-2 truncate">
                                    "{subtitles[selectedSubIndex].words?.[selectedWordIndex]?.text}"
                                  </span>
                                  <button 
                                    onClick={(e) => {
                                      if (e.target) e.target.blur();
                                      const maxIdx = (subtitles[selectedSubIndex].words?.length || 1) - 1;
                                      const newIdx = Math.min(maxIdx, selectedWordIndex + 1);
                                      setSelectedWordIndex(newIdx);
                                      const wordStart = subtitles[selectedSubIndex].words?.[newIdx]?.start;
                                      if (wordStart !== undefined && videoRef.current) {
                                        videoRef.current.currentTime = wordStart;
                                        videoRef.current.pause();
                                        setIsPlaying(false);
                                        setCurrentTime(wordStart);
                                      }
                                    }}
                                    disabled={selectedWordIndex === (subtitles[selectedSubIndex].words?.length || 1) - 1}
                                    className="p-1 hover:bg-white/10 rounded text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                                  >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6"/></svg>
                                  </button>
                                </div>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-3 pt-2">
                                <div className="space-y-1.5">
                                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Override Fill</label>
                                  <div className="h-9 w-full rounded-lg overflow-hidden border border-white/10 p-0.5 bg-black hover:border-indigo-500/50 transition-colors">
                                     <input 
                                       type="color" 
                                       value={subtitles[selectedSubIndex].words?.[selectedWordIndex]?.customStyle?.color || subtitles[selectedSubIndex].color || '#ffffff'}
                                       onChange={(e) => updateSelectedWordStyle('color', e.target.value)}
                                       className="w-full h-full cursor-pointer rounded-md border-0 bg-transparent p-0 block"
                                     />
                                  </div>
                                </div>
                                  <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Override Box</label>
                                    <div className="h-9 w-full rounded-lg overflow-hidden border border-white/10 p-0.5 bg-black hover:border-indigo-500/50 transition-colors">
                                       <input 
                                         type="color" 
                                         value={subtitles[selectedSubIndex].words?.[selectedWordIndex]?.customStyle?.backgroundColor || subtitles[selectedSubIndex].backgroundColor || '#000000'}
                                         onChange={(e) => updateSelectedWordStyle('backgroundColor', e.target.value)}
                                         className="w-full h-full cursor-pointer rounded-md border-0 bg-transparent p-0 block"
                                       />
                                    </div>
                                    <div className="flex justify-between items-center pt-2">
                                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Box Opacity</label>
                                      <span className="text-[9px] font-mono text-indigo-400">
                                        {subtitles[selectedSubIndex].words?.[selectedWordIndex]?.customStyle?.backgroundOpacity ?? 100}%
                                      </span>
                                    </div>
                                    <input 
                                      type="range" min="0" max="100"
                                      value={subtitles[selectedSubIndex].words?.[selectedWordIndex]?.customStyle?.backgroundOpacity ?? 100}
                                      onChange={(e) => updateSelectedWordStyle('backgroundOpacity', Number(e.target.value))}
                                      className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                                    />
                                  </div>
                                </div>
                                <div className="space-y-1.5 mt-3">
                                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Font Family</label>
                                  <select
                                    value={subtitles[selectedSubIndex].words?.[selectedWordIndex]?.customStyle?.fontFamily || subtitles[selectedSubIndex].fontFamily || 'Inter'}
                                    onChange={(e) => updateSelectedWordStyle('fontFamily', e.target.value)}
                                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white outline-none focus:border-indigo-500 transition-colors"
                                  >
                                    <option value="Inter">Inter</option>
                                    <option value="Arial">Arial</option>
                                    <option value="Georgia">Georgia</option>
                                    <option value="Verdana">Verdana</option>
                                    <option value="Impact">Impact</option>
                                  </select>
                                </div>
                                <div className="mt-3">
                                  <label className="flex items-center gap-2 cursor-pointer bg-white/5 hover:bg-white/10 p-2.5 rounded-lg border border-white/5 transition-colors group">
                                    <div className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-colors ${subtitles[selectedSubIndex].words?.[selectedWordIndex]?.customStyle?.fontWeight === 'bold' ? 'bg-indigo-500 border-indigo-500' : 'bg-black/40 border-white/20 group-hover:border-white/40'}`}>
                                      {subtitles[selectedSubIndex].words?.[selectedWordIndex]?.customStyle?.fontWeight === 'bold' && <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>}
                                    </div>
                                    <input 
                                      type="checkbox" 
                                      className="hidden"
                                      checked={subtitles[selectedSubIndex].words?.[selectedWordIndex]?.customStyle?.fontWeight === 'bold'}
                                      onChange={(e) => updateSelectedWordStyle('fontWeight', e.target.checked ? 'bold' : 'normal')}
                                    />
                                    <span className="text-xs font-semibold text-slate-300">Force Bold</span>
                                  </label>
                                </div>
                                <div className="pt-3">
                                  <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                                    <label>Custom Size Scale</label>
                                    <span className="text-indigo-400">{subtitles[selectedSubIndex].words?.[selectedWordIndex]?.customStyle?.size || subtitles[selectedSubIndex].fontSize || 24}px</span>
                                  </div>
                                  <input 
                                    type="range" 
                                    min="12" max="150"
                                    value={subtitles[selectedSubIndex].words?.[selectedWordIndex]?.customStyle?.size || subtitles[selectedSubIndex].fontSize || 24}
                                    onChange={(e) => updateSelectedWordStyle('size', Number(e.target.value))}
                                    className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                                  />
                                </div>

                              <button 
                                onClick={() => {
                                   updateSelectedWordStyle('color', undefined);
                                   updateSelectedWordStyle('size', undefined);
                                   updateSelectedWordStyle('fontWeight', undefined);
                                   updateSelectedWordStyle('backgroundColor', undefined);
                                   updateSelectedWordStyle('backgroundOpacity', undefined);
                                   updateSelectedWordStyle('xPx', undefined);
                                   updateSelectedWordStyle('yPx', undefined);
                                }}
                                className="w-full py-2 bg-rose-500/10 hover:bg-rose-500/20 active:bg-rose-500/10 text-rose-400 text-xs font-bold rounded-lg border border-rose-500/20 transition-colors mt-2"
                              >
                                Revoke Overrides
                              </button>

                               {selectedWordIndex < (subtitles[selectedSubIndex].words?.length || 1) - 1 && (
                                 <button 
                                   onClick={(e) => {
                                     if (e.currentTarget) e.currentTarget.blur();
                                     const maxIdx = (subtitles[selectedSubIndex].words?.length || 1) - 1;
                                     const newIdx = Math.min(maxIdx, selectedWordIndex + 1);
                                     setSelectedWordIndex(newIdx);
                                     const wordStart = subtitles[selectedSubIndex].words?.[newIdx]?.start;
                                     if (wordStart !== undefined && videoRef.current) {
                                       videoRef.current.currentTime = wordStart;
                                       videoRef.current.pause();
                                       setIsPlaying(false);
                                       setCurrentTime(wordStart);
                                     }
                                   }}
                                   className="w-full py-3 bg-emerald-500/20 hover:bg-emerald-500/30 active:bg-emerald-500/40 text-emerald-400 text-sm font-bold rounded-lg border border-emerald-500/30 transition-all mt-4 shadow-[0_0_15px_rgba(16,185,129,0.1)] flex justify-center items-center gap-2"
                                 >
                                   Set & Next Word
                                   <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6"/></svg>
                                 </button>
                               )}

                           </div>
                         ) : (
                           <div className="bg-black/20 border border-white/5 rounded-xl py-10 px-6 flex flex-col items-center text-center opacity-70">
                             <div className="w-10 h-10 border border-dashed border-slate-500 rounded-full flex items-center justify-center text-slate-500 mb-3">
                                <MousePointer2 size={16} />
                             </div>
                             <p className="text-[13px] font-medium text-slate-300 leading-snug">Click directly on any word floating in the video player above to style it independently.</p>
                           </div>
                         )}
                       </div>
                     )}
                   </div>
                )}
              </div>
            )}
          </div>
        </aside>

      </main>
    </div>
  );
}