import { Mic, Pause, Play, Square } from "lucide-react";
import { useEffect, useState } from "react";
import type { RecordingStatus } from "../types/audio";
import { formatDuration } from "../utils/audioUtils";

interface RecordingControlsProps {
	status: RecordingStatus;
	onStartRecording: () => void;
	onStopRecording: () => void;
	onPauseRecording: () => void;
	onResumeRecording: () => void;
	onClearTranscriptions: () => void;
	disabled?: boolean;
}

export function RecordingControls({
	status,
	onStartRecording,
	onStopRecording,
	onPauseRecording,
	onResumeRecording,
	onClearTranscriptions,
	disabled = false,
}: RecordingControlsProps) {
	const [recordingTime, setRecordingTime] = useState(0);

	useEffect(() => {
		let interval: NodeJS.Timeout;

		if (status === "recording") {
			interval = setInterval(() => {
				setRecordingTime((prev) => prev + 1);
			}, 1000);
		} else if (status === "idle") {
			setRecordingTime(0);
		}

		return () => {
			if (interval) {
				clearInterval(interval);
			}
		};
	}, [status]);

	const isRecording = status === "recording";
	const isPaused = status === "paused";
	const isProcessing = status === "processing";

	return (
		<div className="flex flex-col items-center space-y-6">
			{/* Recording Status Indicator */}
			<div className="flex items-center space-x-3">
				<div
					className={`w-3 h-3 rounded-full ${
						isRecording
							? "bg-red-500 animate-pulse"
							: isPaused
								? "bg-yellow-500"
								: isProcessing
									? "bg-blue-500 animate-pulse"
									: "bg-gray-300"
					}`}
				/>
				<span className="text-sm font-medium text-gray-700">
					{isRecording
						? "Recording"
						: isPaused
							? "Paused"
							: isProcessing
								? "Processing"
								: "Ready"}
				</span>
			</div>

			{/* Duration Display */}
			{(isRecording || isPaused) && (
				<div className="text-2xl font-mono font-bold text-gray-800">
					{formatDuration(recordingTime)}
				</div>
			)}

			{/* Control Buttons */}
			<div className="flex items-center space-x-4">
				{!isRecording && !isPaused && (
					<button
						type="button"
						onClick={onStartRecording}
						disabled={disabled || isProcessing}
						className="flex items-center justify-center w-16 h-16 bg-red-500 hover:bg-red-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-full shadow-lg transition-colors duration-200"
						title="Start Recording"
					>
						<Mic className="w-6 h-6" />
					</button>
				)}

				{isRecording && (
					<>
						<button
							type="button"
							onClick={onPauseRecording}
							className="flex items-center justify-center w-12 h-12 bg-yellow-500 hover:bg-yellow-600 text-white rounded-full shadow-lg transition-colors duration-200"
							title="Pause Recording"
						>
							<Pause className="w-5 h-5" />
						</button>

						<button
							type="button"
							onClick={onStopRecording}
							className="flex items-center justify-center w-12 h-12 bg-gray-600 hover:bg-gray-700 text-white rounded-full shadow-lg transition-colors duration-200"
							title="Stop Recording"
						>
							<Square className="w-5 h-5" />
						</button>
					</>
				)}

				{isPaused && (
					<>
						<button
							type="button"
							onClick={onResumeRecording}
							className="flex items-center justify-center w-12 h-12 bg-green-500 hover:bg-green-600 text-white rounded-full shadow-lg transition-colors duration-200"
							title="Resume Recording"
						>
							<Play className="w-5 h-5" />
						</button>

						<button
							type="button"
							onClick={onStopRecording}
							className="flex items-center justify-center w-12 h-12 bg-gray-600 hover:bg-gray-700 text-white rounded-full shadow-lg transition-colors duration-200"
							title="Stop Recording"
						>
							<Square className="w-5 h-5" />
						</button>
					</>
				)}
			</div>

			{/* Additional Actions */}
			<div className="flex space-x-2">
				<button
					type="button"
					onClick={onClearTranscriptions}
					disabled={isRecording || isPaused || isProcessing}
					className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 disabled:bg-gray-50 disabled:cursor-not-allowed text-gray-700 rounded-lg transition-colors duration-200"
				>
					Clear All
				</button>
			</div>
		</div>
	);
}
