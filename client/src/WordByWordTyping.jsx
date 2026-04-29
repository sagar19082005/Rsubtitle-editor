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
  isPlaying = false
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
    
    if (enableInteraction || !isPlaying) {
      // Show full sentence when paused for styling
      visible = segment.words;
    } else if (type === 'word-type') {
      // Only the currently spoken word
      visible = segment.words.filter(w => videoCurrentTime >= w.start && videoCurrentTime < w.end);
    } else if (type === 'typing-word') {
      // Progressive typing
      visible = segment.words.filter(w => videoCurrentTime >= w.start);
    } else {
      // Karaoke (word-studio) or fallback - show all words
      visible = segment.words;
    }

    setVisibleWords(visible);
  }, [segment, videoCurrentTime, isPlaying, enableInteraction]);

  const getWordStyle = useCallback((word) => {
    const wordStyle = word.customStyle || {};
    const defaults = segmentDefaultStyle;

    const color = wordStyle.color || defaults.color || '#ffffff';
    const font = wordStyle.fontFamily || wordStyle.font || defaults.fontFamily || 'Arial';
    const size = wordStyle.size || defaults.fontSize || 36;
    const fontWeight = wordStyle.fontWeight || defaults.fontWeight || 'normal';
    const bgColor = wordStyle.backgroundColor || 'transparent';
    const padding = wordStyle.backgroundColor && wordStyle.backgroundColor !== 'transparent' ? '4px 8px' : '0px';
    const borderRadius = wordStyle.backgroundColor && wordStyle.backgroundColor !== 'transparent' ? '6px' : '0px';

    return {
      color,
      fontFamily: font,
      fontSize: `${size}px`,
      fontWeight,
      backgroundColor: bgColor,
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
  
  return (
    <div className="absolute inset-0 pointer-events-none flex justify-center items-end pb-[15%]">
      <Draggable nodeRef={containerRef} disabled={draggableMode} position={{x: segment.xPx || 0, y: segment.yPx || 0}} onStop={onDragStop}>
        <div
          ref={containerRef}
          className={`word-typing-container w-max max-w-[95%] pointer-events-auto ${draggableMode ? '' : 'cursor-grab active:cursor-grabbing hover:scale-105 transition-transform'}`}
          style={{
          background: `rgba(${hexToRgb(containerBgColor).join(',')}, ${containerBgOpacity})`,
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

          const wordEl = (
            <span
              key={mapKey}
              className={`word-span ${isActive && showActiveAnimation ? 'text-shadow-active scale-110' : ''}`}
              onClick={(e) => handleWordClick(wordIndex, e)}
              style={{
                ...wordStyle,
                display: 'inline-block',
                whiteSpace: 'nowrap',
                transition: draggableMode ? 'none' : 'all 0.2s ease',
                cursor: draggableMode ? 'grab' : (enableInteraction ? 'pointer' : 'default'),
                ...(isActive && showActiveAnimation && {
                  textShadow: '0px 0px 10px rgba(255, 255, 255, 0.8)',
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