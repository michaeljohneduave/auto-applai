import { AlertCircle, AlertTriangle, Loader2 } from "lucide-react";
import { useEffect } from "react";
import { RecordingControls } from "./components/RecordingControls";
import { TranscriptionDisplay } from "./components/TranscriptionDisplay";
import { useAudioRecorder } from "./hooks/useAudioRecorder";
import { useTranscription } from "./hooks/useTranscription";

function App() {
	const {
		status: recordingStatus,
		hasPermission,
		error: recordingError,
		startRecording,
		stopRecording,
		pauseRecording,
		resumeRecording,
		requestPermission,
	} = useAudioRecorder();

	const {
		transcribe,
		transcriptions,
		status: transcriptionStatus,
		statusMessage,
		progress,
		error: transcriptionError,
		clearTranscriptions,
		isReady: isTranscriberReady,
		isProcessing: isTranscribing,
	} = useTranscription();

	// Request microphone permission on app load
	useEffect(() => {
		if (hasPermission === null) {
			requestPermission();
		}
	}, [hasPermission, requestPermission]);

	const handleStartRecording = async () => {
		if (hasPermission === false) {
			await requestPermission();
			return;
		}
		await startRecording();
	};

	const handleStopRecording = async () => {
		const audioData = await stopRecording();
		if (audioData && audioData.length > 0) {
			await transcribe(audioData);
		}
	};

	const error = recordingError || transcriptionError;
	const isReady = hasPermission && isTranscriberReady;
	const currentStatus =
		recordingStatus !== "idle" ? recordingStatus : transcriptionStatus;

	return (
		<div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
			<header className="bg-white shadow-sm border-b border-gray-200">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
					<div className="text-center">
						<h1 className="text-3xl font-bold text-gray-900">Speech to Text</h1>
						<p className="mt-2 text-sm text-gray-600">
							Real-time speech transcription powered by Whisper AI
						</p>
					</div>
				</div>
			</header>

			<main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="space-y-8">
					{/* Permission and Status */}
					{hasPermission === false && (
						<div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
							<div className="flex items-center space-x-2">
								<AlertTriangle className="w-5 h-5 text-yellow-600" />
								<span className="text-sm text-yellow-800">
									Microphone access is required for recording. Please grant
									permission to continue.
								</span>
								<button
									type="button"
									onClick={requestPermission}
									className="ml-auto px-3 py-1 bg-yellow-200 hover:bg-yellow-300 text-yellow-800 rounded text-sm transition-colors duration-200"
								>
									Grant Permission
								</button>
							</div>
						</div>
					)}

					{/* Model Loading Status */}
					{!isTranscriberReady && hasPermission && (
						<div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
							<div className="flex items-center space-x-2">
								<Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
								<span className="text-sm text-blue-800">
									{statusMessage || "Loading speech recognition model..."}
								</span>
								{progress > 0 && (
									<div className="ml-auto flex items-center space-x-2">
										<div className="w-24 bg-blue-200 rounded-full h-2">
											<div
												className="bg-blue-600 h-2 rounded-full transition-all duration-300"
												style={{ width: `${progress}%` }}
											/>
										</div>
										<span className="text-xs text-blue-600">{progress}%</span>
									</div>
								)}
							</div>
						</div>
					)}

					{/* Error Display */}
					{error && (
						<div className="bg-red-50 border border-red-200 rounded-lg p-4">
							<div className="flex items-center space-x-2">
								<AlertCircle className="w-5 h-5 text-red-600" />
								<span className="text-sm text-red-800">{error}</span>
							</div>
						</div>
					)}

					{/* Recording Controls */}
					<div className="bg-white rounded-xl shadow-lg p-8">
						<RecordingControls
							status={currentStatus}
							onStartRecording={handleStartRecording}
							onStopRecording={handleStopRecording}
							onPauseRecording={pauseRecording}
							onResumeRecording={resumeRecording}
							onClearTranscriptions={clearTranscriptions}
							disabled={!isReady}
						/>
					</div>

					{/* Transcription Display */}
					<TranscriptionDisplay
						transcriptions={transcriptions}
						statusMessage={statusMessage}
						progress={progress}
						isProcessing={isTranscribing}
						error={transcriptionError}
					/>
				</div>
			</main>

			{/* Footer */}
			<footer className="bg-white border-t border-gray-200 mt-12">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
					<div className="text-center text-sm text-gray-500">
						<p>Powered by Transformer.js and Whisper AI</p>
						<p className="mt-1">
							Ready: {isReady ? "✅" : "⏳"} | Model: Whisper Tiny EN |
							Transcriptions: {transcriptions.length}
						</p>
					</div>
				</div>
			</footer>
		</div>
	);
}

export default App;
