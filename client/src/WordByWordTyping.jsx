import React, { useEffect, useState, useCallback, useRef } from 'react';
import PropTypes from 'prop-types';
import Draggable from 'react-draggable';
import './word-typing-styles.css';

/**
 * WordByWordTyping - React Component for Word-by-Word Typing Effect
 */
const WordByWordTyping = ({
  segment,
  videoCurrentTime,
  segmentDefaultStyle = {},
  onWordClick = null,
  enableInteraction = false,
  showActiveAnimation = true,
  draggableMode = false,
  onWordDragStop = null,
  onDragStop = null,
  isPlaying = false,
  selectedWordIndex = null
}) => {
  const [visibleWords, setVisibleWords] = useState([]);
  const [activeWordIndexState, setActiveWordIndexState] = useState(-1);
  const activeWordIndex = activeWordIndexState;
  const containerRef = useRef(null);
  const wordRefs = useRef({});

  const getWordRef = (key) => {
    if (!wordRefs.current[key]) {
      wordRefs.current[key] = React.createRef();
    }
    return wordRefs.current[key];
  };

  const calculateVisibleWords = useCallback(() => {
    if (!segment?.words || segment.words.length === 0) {
      // Fallback: render entire segment text conceptually mapped as a single word
      setVisibleWords([{ text: segment?.text || '', start: segment?.start, end: segment?.end }]);
      setActiveWordIndexState(0);
      return;
    }

    let activeIdx = -1;
    for (let i = segment.words.length - 1; i >= 0; i--) {
      if (videoCurrentTime >= segment.words[i].start) {
        activeIdx = i;
        break;
      }
    }
    setActiveWordIndexState(activeIdx);

    let visible = [];
    const type = segment.type || segment.subtitleType || 'typing-word';
    
    if (type === 'word-type') {
      if (enableInteraction && selectedWordIndex !== null && segment.words[selectedWordIndex]) {
        visible = [segment.words[selectedWordIndex]];
      } else {
        const idxToShow = activeIdx >= 0 ? activeIdx : 0;
        visible = [segment.words[idxToShow]];
      }
    } else if (type === 'word-cards') {
      // Editor: show only selected word; Playback: all words (render handles splitting)
      if (enableInteraction && selectedWordIndex !== null && segment.words[selectedWordIndex]) {
        visible = [segment.words[selectedWordIndex]];
      } else {
        visible = segment.words;
      }
    } else if (type === 'word-reveal') {
      // Build-Up: ALL words always visible in layout; individual reveal state handled in render
      visible = segment.words;
    } else if (enableInteraction || !isPlaying) {
      // Show full sentence when paused for styling
      visible = segment.words;
    } else if (type === 'typing-word') {
      // Progressive typing — words appear and container grows
      visible = segment.words.filter(w => videoCurrentTime >= w.start);
    } else {
      // Karaoke (word-studio) or fallback - show all words
      visible = segment.words;
    }

    setVisibleWords(visible);
  }, [segment, videoCurrentTime, isPlaying, enableInteraction, selectedWordIndex]);

  useEffect(() => {
    calculateVisibleWords();
  }, [calculateVisibleWords]);

  const getWordStyle = useCallback((word) => {
    const wordStyle = word.customStyle || {};
    const defaults = segmentDefaultStyle;

    const color = wordStyle.color || defaults.color || '#ffffff';
    const font = wordStyle.fontFamily || wordStyle.font || defaults.fontFamily || 'Arial';
    const size = wordStyle.size || defaults.fontSize || 36;
    const fontWeight = wordStyle.fontWeight || defaults.fontWeight || 'normal';
    let baseBgColor = wordStyle.backgroundColor;
    let bgOpacity = wordStyle.backgroundOpacity !== undefined ? wordStyle.backgroundOpacity / 100 : undefined;

    if (!baseBgColor || baseBgColor === 'transparent') {
        const segmentType = segment?.type || segment?.subtitleType || 'typing-word';
        if (wordStyle.backgroundOpacity !== undefined) {
            baseBgColor = defaults.backgroundColor || '#000000';
        } else if ((segmentType === 'word-type' || segmentType === 'word-reveal' || segmentType === 'word-cards') && defaults.backgroundOpacity !== 0) {
            baseBgColor = defaults.backgroundColor || '#000000';
            bgOpacity = bgOpacity !== undefined ? bgOpacity : (defaults.backgroundOpacity ?? 60) / 100;
        } else {
            baseBgColor = 'transparent';
            bgOpacity = 0;
        }
    }
    
    // Default opacity fallback if color was provided but opacity wasn't
    if (bgOpacity === undefined) bgOpacity = 1;

    let finalBgColor = baseBgColor;
    if (baseBgColor !== 'transparent' && baseBgColor.startsWith('#')) {
       finalBgColor = `rgba(${hexToRgb(baseBgColor).join(',')}, ${bgOpacity})`;
    }

    const padding = baseBgColor !== 'transparent' ? '4px 8px' : '0px';
    const borderRadius = baseBgColor !== 'transparent' ? '6px' : '0px';

    return {
      color,
      fontFamily: font,
      fontSize: `${size}px`,
      fontWeight,
      backgroundColor: finalBgColor,
      padding,
      borderRadius,
    };
  }, [segmentDefaultStyle]);

  const hexToRgb = (hex) => {
    if (!hex) return [0, 0, 0];
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    hex = hex.replace(shorthandRegex, function(m, r, g, b) {
      return r + r + g + g + b + b;
    });
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? [
      parseInt(result[1], 16),
      parseInt(result[2], 16),
      parseInt(result[3], 16)
    ] : [0, 0, 0];
  };

  const handleWordClick = (wordIndex, e) => {
    if (enableInteraction && onWordClick) {
      e.stopPropagation(); // Prevent propagating to global click
      onWordClick(wordIndex);
    }
  };

  if (visibleWords.length === 0) {
    return null;
  }

  const containerBgColor = segment?.backgroundColor || '#000000';
  const containerBgOpacity = (segment?.backgroundOpacity ?? 60) / 100;
  const segmentType = segment?.type || segment?.subtitleType || 'typing-word';
  
  // word-type, word-reveal and word-cards all use transparent container; background is per-word instead
  const actualContainerBg = (segmentType === 'word-type' || segmentType === 'word-reveal' || segmentType === 'word-cards') ? 'transparent' : `rgba(${hexToRgb(containerBgColor).join(',')}, ${containerBgOpacity})`;

  // ── Word Cards: hybrid mode ─────────────────────────────────────────────
  // A word floats as an independent card ONLY if it has been dragged to a custom
  // position (xPx or yPx set). Words styled with color/font but NOT repositioned
  // stay in the word-reveal build-up line, which still applies their custom colors.
  if (segmentType === 'word-cards') {
    // A word gets a floating card if it was dragged to a non-default position
    const isWordPositioned = (word) => {
      const cs = word.customStyle || {};
      return (cs.xPx !== undefined) || (cs.yPx !== undefined);
    };

    // A word should remain visible if it has custom styling applied
    const isWordStyled = (word) => {
      const cs = word.customStyle || {};
      return (cs.color !== undefined) || (cs.backgroundColor !== undefined) || 
             (cs.size !== undefined) || (cs.fontFamily !== undefined) || 
             (cs.fontWeight !== undefined) || (cs.backgroundOpacity !== undefined);
    };

    // ── EDITOR MODE ──────────────────────────────────────────────────────────
    if (enableInteraction) {
      const wordIdx = selectedWordIndex !== null ? selectedWordIndex : 0;
      const word = segment.words?.[wordIdx];
      if (!word) return null;
      const ws = getWordStyle(word);
      const wx = word.customStyle?.xPx || 0;
      const wy = word.customStyle?.yPx || 0;

      // Show all customized words (styled or positioned) as reference, excluding the selected one
      const customizedWords = (segment.words || []).filter((w, i) => {
        if (i === wordIdx) return false;
        return isWordStyled(w) || isWordPositioned(w);
      });

      return (
        <div className="absolute inset-0 pointer-events-none">
          {/* Customized words — dimmed reference cards at their custom locations */}
          {customizedWords.map((w) => {
            const wi = segment.words.indexOf(w);
            const wStyle = getWordStyle(w);
            const wx2 = w.customStyle?.xPx || 0;
            const wy2 = w.customStyle?.yPx || 0;
            return (
              <div key={`edit-ref-${wi}`} className="absolute inset-0 flex justify-center items-end" style={{ paddingBottom: '15%' }}>
                <div style={{ ...wStyle, display: 'inline-block', whiteSpace: 'nowrap', transform: `translate(${wx2}px, ${wy2}px)`, opacity: 0.35 }}>
                  {w.text}
                </div>
              </div>
            );
          })}
          {/* Current selected word — draggable + purple dashed outline */}
          <div className="absolute inset-0 flex justify-center items-end" style={{ paddingBottom: '15%' }}>
            <Draggable
              nodeRef={containerRef}
              position={{ x: wx, y: wy }}
              onStop={(e, data) => { e.stopPropagation(); if (onWordDragStop) onWordDragStop(wordIdx, e, data); }}
            >
              <div
                ref={containerRef}
                className="pointer-events-auto cursor-grab active:cursor-grabbing"
                style={{ ...ws, display: 'inline-block', whiteSpace: 'nowrap', outline: '2px dashed rgba(168,85,247,0.7)', outlineOffset: '4px' }}
                onClick={(e) => handleWordClick(wordIdx, e)}
              >
                {word.text}
              </div>
            </Draggable>
          </div>
        </div>
      );
    }

    // ── PLAYBACK MODE: hybrid render ───────────────────────────────────────
    const allWords = segment.words || [];
    const activeColor = segment.activeColor || '#34d399';
    
    // Positioned or styled words: appear and STAY at their spot (or center if styled but not positioned)
    // Unpositioned & unstyled words: show ONE AT A TIME at center-bottom (sequential ticker)
    const persistentWords = allWords.filter(w => isWordPositioned(w) || isWordStyled(w));
    const tickerWords = allWords.filter(w => !isWordPositioned(w) && !isWordStyled(w));

    // For ticker words: find the LAST word that has started = the current active one
    const currentTickerWord = tickerWords.reduce((last, w) => {
      return videoCurrentTime >= w.start ? w : last;
    }, null);

    return (
      <div className="absolute inset-0 pointer-events-none">
        {/* Persistent words (positioned or styled) — stay visible at their spot until segment ends */}
        {persistentWords.map((word) => {
          // Hide words before they start OR after segment ends
          if (videoCurrentTime < word.start || videoCurrentTime >= segment.end) return null;
          const wordIdx = allWords.indexOf(word);
          const ws = getWordStyle(word);
          const wx = word.customStyle?.xPx ?? 0;
          const wy = word.customStyle?.yPx ?? 0;
          const isPositioned = isWordPositioned(word);
          
          return (
            <div 
              key={`wcard-p-${wordIdx}`} 
              className="absolute inset-0 flex justify-center items-end" 
              style={{ 
                paddingBottom: '15%',
                // Position the outer wrapper for positioned words
                ...(isPositioned && { transform: `translate(${wx}px, ${wy}px)` })
              }}
            >
              <div 
                className={isPositioned ? "word-card-pop-positioned" : "word-card-pop"}
                style={{ 
                  ...ws, 
                  display: 'inline-block', 
                  whiteSpace: 'nowrap'
                }}
              >
                {word.text}
              </div>
            </div>
          );
        })}

        {/* Ticker words (unpositioned & unstyled) — ONE AT A TIME at center */}
        {currentTickerWord && (() => {
          const wordIdx = allWords.indexOf(currentTickerWord);
          const ws = getWordStyle(currentTickerWord);
          return (
            <div key={`wcard-u-active-${wordIdx}`} className="absolute inset-0 flex justify-center items-end" style={{ paddingBottom: '15%' }}>
              <div className="word-card-pop" style={{ ...ws, display: 'inline-block', whiteSpace: 'nowrap' }}>
                {currentTickerWord.text}
              </div>
            </div>
          );
        })()}
      </div>
    );
  }
  // ── End Word Cards ────────────────────────────────────────────────────────

  // ── Word Type (One Word at a Time): similar to word-cards but shows ONE word ────
  if (segmentType === 'word-type') {
    const allWords = segment.words || [];
    const isWordPositioned = (word) => {
      const cs = word.customStyle || {};
      return (cs.xPx !== undefined) || (cs.yPx !== undefined);
    };
    const isWordStyled = (word) => {
      const cs = word.customStyle || {};
      return (cs.color !== undefined) || (cs.backgroundColor !== undefined) || 
             (cs.size !== undefined) || (cs.fontFamily !== undefined) || 
             (cs.fontWeight !== undefined) || (cs.backgroundOpacity !== undefined);
    };

    // ── EDITOR MODE ──────────────────────────────────────────────────────────
    if (enableInteraction) {
      const wordIdx = selectedWordIndex !== null ? selectedWordIndex : 0;
      const word = allWords?.[wordIdx];
      if (!word) return null;
      const ws = getWordStyle(word);
      const wx = word.customStyle?.xPx || 0;
      const wy = word.customStyle?.yPx || 0;

      return (
        <div className="absolute inset-0 pointer-events-none">
          {/* Background shadow words - show all words faded for context */}
          <div className="absolute inset-0 flex justify-center items-end" style={{ paddingBottom: '15%' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center', alignItems: 'center', opacity: 0.3, maxWidth: '90%' }}>
              {allWords.map((w, i) => (
                <div key={`shadow-${i}`} style={{ fontSize: '14px', color: '#888' }}>
                  {w.text}
                </div>
              ))}
            </div>
          </div>
          {/* Current selected word - draggable with outline */}
          <div className="absolute inset-0 flex justify-center items-end" style={{ paddingBottom: '15%' }}>
            <Draggable
              nodeRef={containerRef}
              position={{ x: wx, y: wy }}
              onStop={(e, data) => { e.stopPropagation(); if (onWordDragStop) onWordDragStop(wordIdx, e, data); }}
            >
              <div
                ref={containerRef}
                className="pointer-events-auto cursor-grab active:cursor-grabbing"
                style={{ ...ws, display: 'inline-block', whiteSpace: 'nowrap', outline: '2px dashed rgba(168,85,247,0.7)', outlineOffset: '4px' }}
                onClick={(e) => { e.stopPropagation(); }}
              >
                {word.text}
              </div>
            </Draggable>
          </div>
        </div>
      );
    }

    // ── PLAYBACK MODE ─────────────────────────────────────────────────────────
    const currentWord = allWords.reduce((last, w) => {
      return videoCurrentTime >= w.start ? w : last;
    }, null);

    if (!currentWord || videoCurrentTime >= segment.end) return null;

    const wordIdx = allWords.indexOf(currentWord);
    const ws = getWordStyle(currentWord);
    const wx = currentWord.customStyle?.xPx ?? 0;
    const wy = currentWord.customStyle?.yPx ?? 0;
    const isPositioned = isWordPositioned(currentWord);

    return (
      <div 
        className="absolute inset-0 pointer-events-none flex justify-center items-end" 
        style={{
          paddingBottom: '15%',
          ...(isPositioned && { transform: `translate(${wx}px, ${wy}px)` })
        }}
      >
        <div 
          className={isPositioned ? "word-card-pop-positioned" : "word-card-pop"}
          style={{ 
            ...ws, 
            display: 'inline-block', 
            whiteSpace: 'nowrap'
          }}
        >
          {currentWord.text}
        </div>
      </div>
    );
  }
  // ── End Word Type ────────────────────────────────────────────────────────────
  
  return (
    <div className="absolute inset-0 pointer-events-none flex justify-center items-end pb-[15%]">
      <Draggable nodeRef={containerRef} disabled={draggableMode} position={{x: segment.xPx || 0, y: segment.yPx || 0}} onStop={onDragStop}>
        <div
          ref={containerRef}
          className={`word-typing-container w-max max-w-[95%] pointer-events-auto ${draggableMode ? '' : 'cursor-grab active:cursor-grabbing hover:scale-105 transition-transform'}`}
          style={{
          background: actualContainerBg,
          borderRadius: '8px',
          padding: '12px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: segmentType === 'word-reveal' ? '0px' : '6px',
        }}
      >
        {visibleWords.map((word, index) => {
          const wordIndex = segment.words.indexOf(word);
          const isActive = wordIndex === activeWordIndex;
          const wordStyle = getWordStyle(word);

          const wordX = word.customStyle?.xPx || 0;
          const wordY = word.customStyle?.yPx || 0;
          const mapKey = `${word.text}-${index}-${word.start}`;

          const activeColor = segment.activeColor || '#34d399'; // Emerald default

          // ── Word Reveal (Build-Up) mode ──────────────────────────────────
          // In this mode ALL words are always in the DOM so the layout never
          // shifts. Words that haven't been spoken yet are invisible (but still
          // take up space). Words are revealed with a pop animation as audio
          // reaches them.  We use a unique key-suffix so React re-mounts the
          // span (replaying the CSS animation) whenever a word first appears.
          if (segmentType === 'word-reveal' && !enableInteraction) {
            const isRevealed = videoCurrentTime >= word.start;
            const revealKey = `${mapKey}-${isRevealed ? 'on' : 'off'}`;

            return (
              <span
                key={revealKey}
                className={`word-reveal-word ${
                  isRevealed
                    ? isActive ? 'word-reveal-active' : 'word-reveal-visible'
                    : 'word-reveal-hidden'
                }`}
                onClick={(e) => handleWordClick(wordIndex, e)}
                style={{
                  ...wordStyle,
                  display: 'inline-block',
                  whiteSpace: 'nowrap',
                  cursor: 'default',
                  // Active spoken word gets the activeColor highlight
                  ...(isRevealed && isActive && showActiveAnimation && {
                    color: activeColor,
                    textShadow: `0px 0px 12px ${activeColor}99, 0px 0px 4px ${activeColor}66`,
                  }),
                }}
              >
                {word.text}
              </span>
            );
          }
          // ── End Word Reveal ───────────────────────────────────────────────

          const scaleStr = isActive && showActiveAnimation ? 'scale(1.1)' : '';
          const translateStr = !draggableMode && (wordX !== 0 || wordY !== 0) ? `translate(${wordX}px, ${wordY}px)` : '';
          const transformValue = `${translateStr} ${scaleStr}`.trim();

          const wordEl = (
            <span
              key={mapKey}
              className={`word-span ${isActive && showActiveAnimation ? 'text-shadow-active' : ''}`}
              onClick={(e) => handleWordClick(wordIndex, e)}
              style={{
                ...wordStyle,
                color: (isActive && showActiveAnimation && segmentType === 'word-studio') ? activeColor : wordStyle.color,
                display: 'inline-block',
                whiteSpace: 'nowrap',
                transition: draggableMode ? 'none' : 'all 0.2s ease',
                cursor: draggableMode ? 'grab' : (enableInteraction ? 'pointer' : 'default'),
                transform: transformValue || undefined,
                ...(isActive && showActiveAnimation && {
                  textShadow: segmentType === 'word-studio' ? `0px 0px 10px ${activeColor}b3` : '0px 0px 10px rgba(255, 255, 255, 0.8)',
                }),
              }}
            >
              {word.text}
            </span>
          );

          if (draggableMode) {
             const wordRef = getWordRef(mapKey);
             return (
               <Draggable 
                 key={mapKey}
                 nodeRef={wordRef}
                 position={{x: wordX, y: wordY}}
                 onStart={(e) => handleWordClick(wordIndex, e)}
                 onStop={(e, data) => {
                    e.stopPropagation();
                    if (onWordDragStop) onWordDragStop(wordIndex, e, data);
                 }}
               >
                 <div ref={wordRef} className="inline-block relative">
                   {wordEl}
                 </div>
               </Draggable>
             );
          }

          return wordEl;
        })}
      </div>
    </Draggable>
    </div>
  );
};

export default WordByWordTyping;