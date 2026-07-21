import { useState, useRef, useCallback } from "react";
import type { RecordingStatus } from "../types/audio";
import { AudioRecorder } from "../utils/audioUtils";

export function useAudioRecorder() {
	const recorderRef = useRef<AudioRecorder | null>(null);
	const [status, setStatus] = useState<RecordingStatus>("idle");
	const [duration, setDuration] = useState(0);
	const [hasPermission, setHasPermission] = useState<boolean | null>(null);
	const [error, setError] = useState<string | null>(null);

	const requestPermission = useCallback(async () => {
		try {
			const recorder = new AudioRecorder();
			const granted = await recorder.requestPermission();
			setHasPermission(granted);

			if (granted) {
				recorderRef.current = recorder;
				setError(null);
			} else {
				setError("Microphone permission is required for recording");
			}

			return granted;
		} catch (err) {
			const errorMessage =
				err instanceof Error ? err.message : "Failed to request permission";
			setError(errorMessage);
			setHasPermission(false);
			return false;
		}
	}, []);

	const startRecording = useCallback(async () => {
		try {
			if (!recorderRef.current) {
				const permissionGranted = await requestPermission();
				if (!permissionGranted) {
					return;
				}
			}

			if (!recorderRef.current) {
				throw new Error("Recorder not initialized");
			}

			await recorderRef.current.startRecording();
			setStatus("recording");
			setDuration(0);
			setError(null);

			// Start duration timer
			const startTime = Date.now();
			const timer = setInterval(() => {
				if (recorderRef.current?.isRecording()) {
					setDuration(Math.floor((Date.now() - startTime) / 1000));
				} else {
					clearInterval(timer);
				}
			}, 1000);
		} catch (err) {
			const errorMessage =
				err instanceof Error ? err.message : "Failed to start recording";
			setError(errorMessage);
			setStatus("error");
		}
	}, [requestPermission]);

	const stopRecording = useCallback(async (): Promise<Float32Array | null> => {
		try {
			if (!recorderRef.current) {
				throw new Error("No active recording");
			}

			setStatus("processing");
			const audioData = await recorderRef.current.stopRecording();
			setStatus("completed");
			setDuration(0);

			return audioData;
		} catch (err) {
			const errorMessage =
				err instanceof Error ? err.message : "Failed to stop recording";
			setError(errorMessage);
			setStatus("error");
			return null;
		}
	}, []);

	const pauseRecording = useCallback(() => {
		try {
			if (!recorderRef.current) {
				throw new Error("No active recording");
			}

			recorderRef.current.pauseRecording();
			setStatus("paused");
		} catch (err) {
			const errorMessage =
				err instanceof Error ? err.message : "Failed to pause recording";
			setError(errorMessage);
		}
	}, []);

	const resumeRecording = useCallback(() => {
		try {
			if (!recorderRef.current) {
				throw new Error("No active recording");
			}

			recorderRef.current.resumeRecording();
			setStatus("recording");
		} catch (err) {
			const errorMessage =
				err instanceof Error ? err.message : "Failed to resume recording";
			setError(errorMessage);
		}
	}, []);

	const reset = useCallback(() => {
		setStatus("idle");
		setDuration(0);
		setError(null);
		recorderRef.current = null;
	}, []);

	return {
		status,
		duration,
		hasPermission,
		error,
		startRecording,
		stopRecording,
		pauseRecording,
		resumeRecording,
		requestPermission,
		reset,
		isRecording: status === "recording",
		isPaused: status === "paused",
		isProcessing: status === "processing",
	};
}
