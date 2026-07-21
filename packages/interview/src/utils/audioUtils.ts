import type { RecordingConfig } from "../types/audio";

export class AudioRecorder {
	private mediaRecorder: MediaRecorder | null = null;
	private audioContext: AudioContext | null = null;
	private stream: MediaStream | null = null;
	private audioChunks: Blob[] = [];
	private config: RecordingConfig = {
		sampleRate: 16000, // Whisper expects 16kHz
		channels: 1, // Mono audio
		bitDepth: 32, // Float32
	};

	constructor(config?: Partial<RecordingConfig>) {
		if (config) {
			this.config = { ...this.config, ...config };
		}
	}

	async requestPermission(): Promise<boolean> {
		try {
			const stream = await navigator.mediaDevices.getUserMedia({
				audio: {
					sampleRate: this.config.sampleRate,
					channelCount: this.config.channels,
					echoCancellation: true,
					noiseSuppression: true,
				},
			});

			// Test and immediately stop the stream
			stream.getTracks().forEach((track) => track.stop());
			return true;
		} catch (error) {
			console.error("Microphone permission denied:", error);
			return false;
		}
	}

	async startRecording(): Promise<void> {
		try {
			this.stream = await navigator.mediaDevices.getUserMedia({
				audio: {
					sampleRate: this.config.sampleRate,
					channelCount: this.config.channels,
					echoCancellation: true,
					noiseSuppression: true,
				},
			});

			this.audioContext = new AudioContext({
				sampleRate: this.config.sampleRate,
			});

			// Reset chunks for new recording
			this.audioChunks = [];

			this.mediaRecorder = new MediaRecorder(this.stream, {
				mimeType: "audio/webm;codecs=opus",
			});

			this.mediaRecorder.ondataavailable = (event) => {
				if (event.data.size > 0) {
					this.audioChunks.push(event.data);
				}
			};

			this.mediaRecorder.start(100); // Collect data every 100ms
		} catch (error) {
			console.error("Failed to start recording:", error);
			throw new Error("Failed to access microphone");
		}
	}

	stopRecording(): Promise<Float32Array> {
		return new Promise((resolve, reject) => {
			if (!this.mediaRecorder) {
				reject(new Error("No active recording"));
				return;
			}

			this.mediaRecorder.onstop = async () => {
				try {
					const audioBlob = new Blob(this.audioChunks, { type: "audio/webm" });
					const audioData = await this.convertToFloat32Array(audioBlob);

					// Cleanup
					this.cleanup();

					resolve(audioData);
				} catch (error) {
					reject(error);
				}
			};

			this.mediaRecorder.stop();
		});
	}

	pauseRecording(): void {
		if (this.mediaRecorder && this.mediaRecorder.state === "recording") {
			this.mediaRecorder.pause();
		}
	}

	resumeRecording(): void {
		if (this.mediaRecorder && this.mediaRecorder.state === "paused") {
			this.mediaRecorder.resume();
		}
	}

	private async convertToFloat32Array(audioBlob: Blob): Promise<Float32Array> {
		if (!this.audioContext) {
			throw new Error("Audio context not initialized");
		}

		const arrayBuffer = await audioBlob.arrayBuffer();
		const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);

		// Convert to mono if stereo
		let audioData: Float32Array;
		if (audioBuffer.numberOfChannels === 1) {
			audioData = audioBuffer.getChannelData(0);
		} else {
			// Mix down to mono
			const left = audioBuffer.getChannelData(0);
			const right = audioBuffer.getChannelData(1);
			audioData = new Float32Array(left.length);

			for (let i = 0; i < left.length; i++) {
				audioData[i] = (left[i] + right[i]) / 2;
			}
		}

		// Resample to 16kHz if needed
		if (audioBuffer.sampleRate !== this.config.sampleRate) {
			return this.resampleAudio(
				audioData,
				audioBuffer.sampleRate,
				this.config.sampleRate,
			);
		}

		return audioData;
	}

	private resampleAudio(
		audioData: Float32Array,
		fromSampleRate: number,
		toSampleRate: number,
	): Float32Array {
		if (fromSampleRate === toSampleRate) {
			return audioData;
		}

		const ratio = fromSampleRate / toSampleRate;
		const newLength = Math.round(audioData.length / ratio);
		const result = new Float32Array(newLength);

		for (let i = 0; i < newLength; i++) {
			const sourceIndex = i * ratio;
			const index = Math.floor(sourceIndex);
			const fraction = sourceIndex - index;

			if (index + 1 < audioData.length) {
				// Linear interpolation
				result[i] =
					audioData[index] * (1 - fraction) + audioData[index + 1] * fraction;
			} else {
				result[i] = audioData[index];
			}
		}

		return result;
	}

	private cleanup(): void {
		if (this.stream) {
			this.stream.getTracks().forEach((track) => track.stop());
			this.stream = null;
		}

		if (this.audioContext) {
			this.audioContext.close();
			this.audioContext = null;
		}

		this.mediaRecorder = null;
		this.audioChunks = [];
	}

	isRecording(): boolean {
		return this.mediaRecorder?.state === "recording";
	}

	isPaused(): boolean {
		return this.mediaRecorder?.state === "paused";
	}

	getState(): "inactive" | "recording" | "paused" {
		return this.mediaRecorder?.state || "inactive";
	}
}

export function formatDuration(seconds: number): string {
	const mins = Math.floor(seconds / 60);
	const secs = Math.floor(seconds % 60);
	return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function detectSilence(
	audioData: Float32Array,
	threshold = 0.01,
): boolean {
	const rms = Math.sqrt(
		audioData.reduce((sum, sample) => sum + sample * sample, 0) /
			audioData.length,
	);
	return rms < threshold;
}
