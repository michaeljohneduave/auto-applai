import { AlertCircle, Clock, Copy, Download, Mic } from "lucide-react";
import { useEffect, useRef } from "react";
import type { TranscriptionResult } from "../types/audio";

interface TranscriptionDisplayProps {
	transcriptions: TranscriptionResult[];
	statusMessage: string;
	progress: number;
	isProcessing: boolean;
	error: string | null;
}

export function TranscriptionDisplay({
	transcriptions,
	statusMessage,
	progress,
	isProcessing,
	error,
}: TranscriptionDisplayProps) {
	const endRef = useRef<HTMLDivElement>(null);

	// Auto-scroll to bottom when new transcriptions are added
	useEffect(() => {
		if (transcriptions.length > 0) {
			endRef.current?.scrollIntoView({ behavior: "smooth" });
		}
	}, [transcriptions.length]);

	const copyToClipboard = async (text: string) => {
		try {
			await navigator.clipboard.writeText(text);
		} catch (err) {
			console.error("Failed to copy text:", err);
		}
	};

	const exportTranscriptions = () => {
		const allText = transcriptions.map((t) => t.text).join(" ");
		const blob = new Blob([allText], { type: "text/plain" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `transcription-${new Date().toISOString().split("T")[0]}.txt`;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
		URL.revokeObjectURL(url);
	};

	return (
		<div className="w-full max-w-4xl mx-auto">
			{/* Status Bar */}
			<div className="mb-4 p-4 bg-gray-50 rounded-lg">
				<div className="flex items-center justify-between">
					<div className="flex items-center space-x-2">
						{isProcessing && (
							<div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
						)}
						<span className="text-sm text-gray-600">
							{statusMessage || "Ready"}
						</span>
					</div>

					{progress > 0 && progress < 100 && (
						<div className="flex items-center space-x-2">
							<div className="w-32 bg-gray-200 rounded-full h-2">
								<div
									className="bg-blue-500 h-2 rounded-full transition-all duration-300"
									style={{ width: `${progress}%` }}
								/>
							</div>
							<span className="text-xs text-gray-500">{progress}%</span>
						</div>
					)}
				</div>
			</div>

			{/* Error Display */}
			{error && (
				<div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
					<div className="flex items-center space-x-2">
						<AlertCircle className="w-5 h-5 text-red-500" />
						<span className="text-sm text-red-700">{error}</span>
					</div>
				</div>
			)}

			{/* Transcriptions */}
			<div className="bg-white border border-gray-200 rounded-lg shadow-sm">
				<div className="p-4 border-b border-gray-200 flex items-center justify-between">
					<h3 className="text-lg font-semibold text-gray-800">
						Transcriptions
					</h3>

					{transcriptions.length > 0 && (
						<div className="flex space-x-2">
							<button
								type="button"
								onClick={() =>
									copyToClipboard(transcriptions.map((t) => t.text).join(" "))
								}
								className="px-3 py-1 text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-md transition-colors duration-200 flex items-center"
								title="Copy all text"
							>
								<Copy className="w-3 h-3 mr-1" />
								Copy All
							</button>
							<button
								type="button"
								onClick={exportTranscriptions}
								className="px-3 py-1 text-xs bg-green-100 hover:bg-green-200 text-green-700 rounded-md transition-colors duration-200 flex items-center"
								title="Download as text file"
							>
								<Download className="w-3 h-3 mr-1" />
								Export
							</button>
						</div>
					)}
				</div>

				<div className="max-h-96 overflow-y-auto">
					{transcriptions.length === 0 ? (
						<div className="p-8 text-center text-gray-500">
							<Mic className="w-12 h-12 mx-auto mb-4 text-gray-300" />
							<p className="text-sm">No transcriptions yet</p>
							<p className="text-xs text-gray-400 mt-1">
								Start recording to see transcriptions here
							</p>
						</div>
					) : (
						<div className="p-4 space-y-4">
							{transcriptions.map((transcription, index) => (
								<div
									key={`transcription-${transcription.timestamp}-${index}`}
									className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-200 group"
								>
									<div className="flex items-start justify-between">
										<div className="flex-1">
											<p className="text-gray-800 leading-relaxed">
												{transcription.text}
											</p>

											{transcription.timestamp && (
												<div className="mt-2 flex items-center space-x-2 text-xs text-gray-500">
													<Clock className="w-3 h-3" />
													<span>
														{new Date(
															transcription.timestamp,
														).toLocaleTimeString()}
													</span>

													{transcription.confidence && (
														<>
															<span>•</span>
															<span>
																Confidence:{" "}
																{Math.round(transcription.confidence * 100)}%
															</span>
														</>
													)}
												</div>
											)}
										</div>

										<button
											type="button"
											onClick={() => copyToClipboard(transcription.text)}
											className="ml-2 p-1 opacity-0 group-hover:opacity-100 text-gray-400 hover:text-gray-600 transition-all duration-200"
											title="Copy this transcription"
										>
											<Copy className="w-4 h-4" />
										</button>
									</div>
								</div>
							))}
						</div>
					)}
					<div ref={endRef} />
				</div>
			</div>
		</div>
	);
}
