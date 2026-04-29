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
    } else if (enableInteraction || !isPlaying) {
      // Show full sentence when paused for styling
      visible = segment.words;
    } else if (type === 'typing-word') {
      // Progressive typing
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
        } else if (segmentType === 'word-type' && defaults.backgroundOpacity !== 0) {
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
  
  // In word-type mode, the background should move with the individual word, not stay on the fixed container
  const actualContainerBg = segmentType === 'word-type' ? 'transparent' : `rgba(${hexToRgb(containerBgColor).join(',')}, ${containerBgOpacity})`;
  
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
          gap: '6px',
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