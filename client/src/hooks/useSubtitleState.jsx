import { useState, useCallback, useRef } from 'react';
import axios from 'axios';

export function useSubtitleState(videoRef) {
  const [videoFile, setVideoFile] = useState(null);
  const [videoUrl, setVideoUrl] = useState(null);
  const [subtitles, setSubtitles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedSubIndex, setSelectedSubIndex] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // Customization Mode (Word Studio)
  const [customizationMode, setCustomizationMode] = useState(false);
  const [selectedWordIndex, setSelectedWordIndex] = useState(null);

  const [globalSettings, setGlobalSettings] = useState({
    fontFamily: 'Inter',
    fontSize: 24,
    color: '#ffffff',
    backgroundColor: '#000000',
    backgroundOpacity: 60,
    fontWeight: 'normal',
    type: 'full' // full, typing-word
  });

  const handleVideoUpload = useCallback((e) => {
    const file = e.target.files[0];
    if (file) {
      setVideoFile(file);
      setVideoUrl(URL.createObjectURL(file));
      setSubtitles([]); 
      setSelectedSubIndex(null);
      setCustomizationMode(false);
      setSelectedWordIndex(null);
    }
  }, []);

  const handleGenerateSubtitles = useCallback(async () => {
    if (!videoFile) return alert('Please select a video file first');
    setLoading(true);
    const formData = new FormData();
    formData.append('video', videoFile);

    try {
      const response = await axios.post('http://localhost:3000/transcribe', formData);
      const { segments } = response.data;
      
      const initializedSegments = segments.map((seg, idx) => ({
        ...seg,
        id: idx,
        x: 50,
        y: 80,
        ...globalSettings,
        words: (seg.words || [])
          .filter(w => w.text && w.text.trim() !== '')
          .map(w => ({ ...w, customStyle: {} }))
      }));
      setSubtitles(initializedSegments);
      if (initializedSegments.length > 0) setSelectedSubIndex(0);
    } catch (error) {
      console.error('Error generating subtitles:', error);
      alert('Failed to generate subtitles. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  }, [videoFile, globalSettings]);

  const handleExport = useCallback(async () => {
    if (subtitles.length === 0 || !videoFile) return alert('Nothing to export');
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('video', videoFile);
      formData.append('segments', JSON.stringify(subtitles));
      formData.append('vWidth', videoRef.current ? videoRef.current.videoWidth : 1280);
      formData.append('vHeight', videoRef.current ? videoRef.current.videoHeight : 720);
      formData.append('subtitleType', globalSettings.type || '');

      const response = await axios.post('http://localhost:3000/export', formData, { 
        responseType: 'blob',
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'subtitled_video.mp4');
      document.body.appendChild(link);
      link.click();
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed');
    } finally {
      setLoading(false);
    }
  }, [subtitles, videoFile, videoRef, globalSettings.type]);

  const updateSelectedSubtitle = useCallback((key, value) => {
    if (selectedSubIndex === null) return;
    setSubtitles(prev => {
      const newSubs = [...prev];
      newSubs[selectedSubIndex] = { ...newSubs[selectedSubIndex], [key]: value };
      return newSubs;
    });
  }, [selectedSubIndex]);

  const updateSelectedWordStyle = useCallback((key, value, specificWordIndex = null) => {
    const targetIdx = specificWordIndex !== null ? specificWordIndex : selectedWordIndex;
    if (selectedSubIndex === null || targetIdx === null) return;
    
    // Ensure position values are numbers
    let finalValue = value;
    if ((key === 'xPx' || key === 'yPx') && value !== undefined) {
      finalValue = Number(value);
    }
    
    setSubtitles(prev => {
      const newSubs = [...prev];
      const seg = { ...newSubs[selectedSubIndex] };
      if (seg && seg.words && seg.words[targetIdx]) {
        seg.words = [...seg.words];
        seg.words[targetIdx] = {
          ...seg.words[targetIdx],
          customStyle: {
            ...seg.words[targetIdx].customStyle,
            [key]: finalValue
          }
        };
        newSubs[selectedSubIndex] = seg;
      }
      return newSubs;
    });
  }, [selectedSubIndex, selectedWordIndex]);

  const applyGlobalSettings = useCallback(() => {
    if (selectedSubIndex !== null && subtitles[selectedSubIndex]) {
        const styleToApply = subtitles[selectedSubIndex];
        setGlobalSettings({
            fontFamily: styleToApply.fontFamily,
            fontSize: styleToApply.fontSize,
            color: styleToApply.color,
            backgroundColor: styleToApply.backgroundColor,
            backgroundOpacity: styleToApply.backgroundOpacity,
            fontWeight: styleToApply.fontWeight,
            type: styleToApply.type
        });
        setSubtitles(prev => prev.map(sub => ({
            ...sub,
            fontFamily: styleToApply.fontFamily,
            fontSize: styleToApply.fontSize,
            color: styleToApply.color,
            backgroundColor: styleToApply.backgroundColor,
            backgroundOpacity: styleToApply.backgroundOpacity,
            fontWeight: styleToApply.fontWeight,
            type: styleToApply.type
        })));
    }
  }, [selectedSubIndex, subtitles]);

  return {
    videoFile, videoUrl, subtitles, setSubtitles, loading,
    selectedSubIndex, setSelectedSubIndex,
    currentTime, setCurrentTime,
    isPlaying, setIsPlaying,
    customizationMode, setCustomizationMode,
    selectedWordIndex, setSelectedWordIndex,
    globalSettings, setGlobalSettings,
    handleVideoUpload, handleGenerateSubtitles, handleExport,
    updateSelectedSubtitle, updateSelectedWordStyle, applyGlobalSettings
  };
}