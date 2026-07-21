import { type Pipeline, pipeline } from "@huggingface/transformers";

// Types for worker communication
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

class TranscriptionWorker {
	private transcriber: Pipeline | null = null;
	private isInitializing = false;
	private initializationPromise: Promise<void> | null = null;

	constructor() {
		// Listen for messages from main thread
		self.addEventListener("message", this.handleMessage.bind(this));

		// Initialize the model when worker starts
		this.initialize();
	}

	private async initialize(): Promise<void> {
		if (this.isInitializing || this.transcriber) {
			return this.initializationPromise || Promise.resolve();
		}

		this.isInitializing = true;
		this.postMessage({
			type: "status",
			status: "Initializing speech recognition model...",
		});

		this.initializationPromise = this.loadModel();

		try {
			await this.initializationPromise;
			this.postMessage({
				type: "status",
				status: "Model loaded successfully",
			});
		} catch (error) {
			this.postMessage({
				type: "error",
				error: `Failed to initialize model: ${error}`,
			});
		} finally {
			this.isInitializing = false;
		}
	}

	private async loadModel(): Promise<void> {
		try {
			// Use the tiny English model for fast performance
			// You can switch to 'Xenova/whisper-small.en' or 'Xenova/whisper-base.en' for better accuracy
			this.transcriber = await pipeline(
				"automatic-speech-recognition",
				"Xenova/whisper-tiny.en",
			);
		} catch (error) {
			console.error("Failed to load Whisper model:", error);
			throw error;
		}
	}

	private async handleMessage(
		event: MessageEvent<TranscriptionMessage>,
	): Promise<void> {
		const { type, audioData, options } = event.data;

		try {
			switch (type) {
				case "initialize":
					await this.initialize();
					break;

				case "transcribe":
					if (!audioData) {
						throw new Error("No audio data provided");
					}
					await this.transcribeAudio(audioData, options);
					break;

				case "status":
					this.postMessage({
						type: "status",
						status: this.transcriber ? "Ready" : "Initializing...",
					});
					break;

				default:
					throw new Error(`Unknown message type: ${type}`);
			}
		} catch (error) {
			this.postMessage({
				type: "error",
				error:
					error instanceof Error ? error.message : "Unknown error occurred",
			});
		}
	}

	private async transcribeAudio(
		audioData: Float32Array,
		options: TranscriptionMessage["options"] = {},
	): Promise<void> {
		if (!this.transcriber) {
			await this.initialize();
			if (!this.transcriber) {
				throw new Error("Transcriber not initialized");
			}
		}

		this.postMessage({
			type: "status",
			status: "Transcribing audio...",
		});

		try {
			const result = await this.transcriber(audioData, {
				// language: options.language || "en",
				// task: options.task || "transcribe",
				chunk_length_s: options.chunk_length_s || 30,
				stride_length_s: options.stride_length_s || 5,
				return_timestamps: true,
				// Force batch size of 1 for better performance on smaller audio clips
				batch_size: 1,
			});

			console.log("result", result);

			this.postMessage({
				type: "result",
				data: {
					text: result.text,
					chunks: result.chunks || [],
					timestamp: Date.now(),
				},
			});

			this.postMessage({
				type: "status",
				status: "Transcription completed",
			});
		} catch (error) {
			console.error("Transcription error:", error);
			throw new Error(`Transcription failed: ${error}`);
		}
	}

	private postMessage(response: TranscriptionResponse): void {
		self.postMessage(response);
	}
}

// Initialize the worker
new TranscriptionWorker();
