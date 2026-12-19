export default function LoadingDots({ className = 'py-32' }) {
    return (
        <div className={`flex items-center justify-center ${className}`}>
            <div className="flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce [animation-delay:0ms]" />
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce [animation-delay:150ms]" />
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce [animation-delay:300ms]" />
            </div>
        </div>
    )
}
