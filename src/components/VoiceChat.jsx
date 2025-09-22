import React, { useState, useEffect, useRef } from 'react';

const VoiceChat = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcription, setTranscription] = useState('');
  const mediaRecorderRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    console.log('Setting up WebSocket');
    socketRef.current = new WebSocket('wss://https://edera.onrender.com/audio');

    socketRef.current.onopen = () => {
      console.log('WebSocket connected successfully');
    };

    socketRef.current.onmessage = (event) => {
      console.log('Received WebSocket message:', event.data);
      setTranscription(event.data); // Displays Spitch transcription in UI
    };

    socketRef.current.onclose = (event) => {
      console.log('WebSocket closed:', event.code, event.reason);
    };

    socketRef.current.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    return () => {
      console.log('Cleaning up WebSocket');
      if (socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.close();
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      console.log('Requesting microphone access');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      console.log('Microphone access granted');
      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0 && socketRef.current.readyState === WebSocket.OPEN) {
          console.log('Sending audio chunk, size:', e.data.size);
          socketRef.current.send(e.data);
          setIsSpeaking(true);
          setTimeout(() => setIsSpeaking(false), 200);
        } else {
          console.log('Skipping chunk: size=', e.data.size, 'WS state=', socketRef.current.readyState);
        }
      };

      mediaRecorderRef.current.onstop = () => {
        console.log('MediaRecorder stopped');
      };

      console.log('Sending start message');
      socketRef.current.send('start');
      mediaRecorderRef.current.start(100); // 100ms chunks
      setIsRecording(true);
    } catch (err) {
      console.error('Mic error:', err.message);
      alert('Microphone access denied or not available: ' + err.message);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      console.log('Stopping recording');
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => {
        console.log('Stopping track:', track.kind);
        track.stop();
      });
      console.log('Sending stop message');
      socketRef.current.send('stop');
      setIsRecording(false);
      setIsSpeaking(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
      <h2 className="text-2xl font-bold mb-4">Real-Time Voice Chat Demo</h2>
      <div className={`text-5xl mb-4 transition-transform duration-200 ${isSpeaking ? 'scale-125 text-orange-500' : 'text-gray-700'}`}>
        🎙️
      </div>
      <div className="space-x-4 mb-4">
        <button
          className={`px-4 py-2 rounded ${isRecording ? 'bg-gray-400' : 'bg-blue-500 hover:bg-blue-600'} text-white`}
          onClick={startRecording}
          disabled={isRecording}
        >
          Start Talking
        </button>
        <button
          className={`px-4 py-2 rounded ${!isRecording ? 'bg-gray-400' : 'bg-red-500 hover:bg-red-600'} text-white`}
          onClick={stopRecording}
          disabled={!isRecording}
        >
          Stop & Transcribe
        </button>
      </div>
      {(transcription || translatedText) && (
        <p className="text-lg text-gray-800 max-w-md text-center">
          Transcription: {transcription}<br />
          Translated: {translatedText}
        </p>
      )}
    </div>
  );
};

export default VoiceChat;