export interface AudioRecordingState {
	isRecording: boolean;
	isPaused: boolean;
	duration: number;
	audioData: Float32Array | null;
}

export interface TranscriptionResult {
	text: string;
	confidence?: number;
	timestamp?: number;
}

export interface RecordingConfig {
	sampleRate: number;
	channels: number;
	bitDepth: number;
}

export type RecordingStatus =
	| "idle"
	| "recording"
	| "paused"
	| "processing"
	| "completed"
	| "error";
