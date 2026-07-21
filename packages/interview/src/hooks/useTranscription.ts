import { useCallback, useEffect, useRef, useState } from "react";
import type { RecordingStatus, TranscriptionResult } from "../types/audio";

interface TranscriptionMessage {
	type: "transcribe" | "initialize" | "status";
	audioData?: Float32Array;
	options?: {
		language?: string;
		task?: "transcribe" | "translate";
		chunk_length_s?: number;
		stride_length_s?: number;
	};
}

interface TranscriptionResponse {
	type: "result" | "error" | "status" | "progress";
	data?: {
		text: string;
		chunks?: unknown[];
		timestamp: number;
		confidence?: number;
	};
	error?: string;
	status?: string;
	progress?: number;
}

export function useTranscription() {
	const workerRef = useRef<Worker | null>(null);
	const [status, setStatus] = useState<RecordingStatus>("idle");
	const [statusMessage, setStatusMessage] = useState<string>("");
	const [progress, setProgress] = useState<number>(0);
	const [transcriptions, setTranscriptions] = useState<TranscriptionResult[]>(
		[],
	);
	const [error, setError] = useState<string | null>(null);

	// Initialize worker
	useEffect(() => {
		const worker = new Worker(
			new URL("../workers/transcription.worker.ts", import.meta.url),
			{ type: "module" },
		);

		worker.onmessage = (event: MessageEvent<TranscriptionResponse>) => {
			const { type, data, error, status, progress } = event.data;

			switch (type) {
				case "result":
					if (data) {
						const newTranscription: TranscriptionResult = {
							text: data.text,
							timestamp: data.timestamp,
							confidence: data.confidence,
						};
						setTranscriptions((prev) => [...prev, newTranscription]);
						setStatus("completed");

						// Auto-reset to ready state after a brief delay, keeping transcriptions
						setTimeout(() => {
							setStatus("idle");
							setStatusMessage("");
							setProgress(0);
						}, 1500);
					}
					break;

				case "error":
					setError(error || "Unknown error");
					setStatus("error");
					break;

				case "status":
					setStatusMessage(status || "");
					if (status === "Model loaded successfully") {
						setStatus("idle");
					} else if (status === "Transcribing audio...") {
						setStatus("processing");
					}
					break;

				case "progress":
					if (progress !== undefined) {
						setProgress(progress);
						setStatusMessage(status || `Loading model: ${progress}%`);
					}
					break;
			}
		};

		worker.onerror = (error) => {
			console.error("Worker error:", error);
			setError("Worker initialization failed");
			setStatus("error");
		};

		workerRef.current = worker;

		// Initialize the worker
		worker.postMessage({ type: "initialize" });

		return () => {
			worker.terminate();
			workerRef.current = null;
		};
	}, []);

	const transcribe = useCallback(
		async (
			audioData: Float32Array,
			options?: {
				language?: string;
				task?: "transcribe" | "translate";
			},
		) => {
			if (!workerRef.current) {
				throw new Error("Worker not initialized");
			}

			setError(null);
			setStatus("processing");

			const message: TranscriptionMessage = {
				type: "transcribe",
				audioData,
				options,
			};

			await new Promise<void>((resolve) => {
				workerRef.current?.postMessage(message);
				resolve();
			});
		},
		[],
	);

	const clearTranscriptions = useCallback(() => {
		setTranscriptions([]);
		setError(null);
		setStatus("idle");
		setStatusMessage("");
		setProgress(0);
	}, []);

	const getWorkerStatus = useCallback(async () => {
		if (!workerRef.current) {
			return;
		}
		await new Promise<void>((resolve) => {
			workerRef.current?.postMessage({ type: "status" });
			resolve();
		});
	}, []);

	return {
		transcribe,
		transcriptions,
		status,
		statusMessage,
		progress,
		error,
		clearTranscriptions,
		getWorkerStatus,
		isReady: status === "idle" && !error,
		isProcessing: status === "processing",
	};
}
