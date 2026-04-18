import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../services/api';

export default function SessionRoom({ token }) {
    const { id } = useParams();
    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);
    const [meetEmbedded, setMeetEmbedded] = useState(false);

    // Coding State
    const [code, setCode] = useState("// Write your code here\nconsole.log('Hello, Skill Swap!');");
    const [output, setOutput] = useState("");

    useEffect(() => {
        // Fetch session details
        axios.get(`${API_URL}/my_sessions`, { headers: { Authorization: `Bearer ${token}` } })
            .then(res => {
                const s = res.data.find(s => s.id === parseInt(id));
                setSession(s);
                setLoading(false);
            })
            .catch(err => setLoading(false));
    }, [id, token]);

    /**
     * Extract the Jitsi room name from a full meet.jit.si URL.
     * e.g. "https://meet.jit.si/SkillSwap-Session-42-abc12345" → "SkillSwap-Session-42-abc12345"
     */
    const getJitsiRoomName = (meetLink) => {
        if (!meetLink) return null;
        try {
            const url = new URL(meetLink);
            // pathname is "/SkillSwap-Session-42-abc12345"
            return url.pathname.replace(/^\//, '');
        } catch {
            // If it's not a valid URL, use it as-is
            return meetLink;
        }
    };

    const runCode = () => {
        try {
            // SAFE FOR DEMO: Capture console.log
            let logs = [];
            const originalLog = console.log;
            console.log = (...args) => logs.push(args.join(' '));

            // Eval is dangerous in prod, but for this demo requirement "Simple inline coding support", client-side eval is acceptable constraint
            // eslint-disable-next-line no-eval
            eval(code);

            console.log = originalLog;
            setOutput(logs.join('\n') || "Code executed successfully (no output)");
        } catch (err) {
            setOutput(`Error: ${err.message}`);
        }
    };

    if (loading) return <div className="text-center text-white p-20">Loading Session...</div>;
    if (!session) return <div className="text-center text-white p-20">Session not found or access denied.</div>;

    const isCodingSession = session.session_type === 'coding';
    const jitsiRoom = getJitsiRoomName(session.meet_link);
    const isJitsiLink = session.meet_link && session.meet_link.includes('meet.jit.si');

    return (
        <div className="min-h-screen bg-transparent text-white p-6 animate-fade-in">
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* LEFT: Session Info & Video Call */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="glass-card p-6 space-y-4">
                        <div className="flex items-center gap-2">
                            <div className={`w-3 h-3 rounded-full ${meetEmbedded ? 'bg-green-500 animate-pulse' : 'bg-amber-500'}`}></div>
                            <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
                                {meetEmbedded ? 'Meeting Active' : 'Ready to Join'}
                            </span>
                        </div>

                        <h1 className="text-2xl font-black">{session.skill_name}</h1>
                        <p className="text-sm text-slate-400">Session ID: {session.id}</p>

                        {/* Embedded Jitsi Meet Video Call */}
                        {isJitsiLink && jitsiRoom ? (
                            <>
                                {meetEmbedded ? (
                                    <div className="aspect-video bg-black rounded-xl overflow-hidden relative border border-white/10">
                                        <iframe
                                            src={`https://meet.jit.si/${jitsiRoom}#config.prejoinConfig.enabled=false`}
                                            style={{ width: '100%', height: '100%', border: 'none' }}
                                            allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
                                            allowFullScreen
                                        />
                                    </div>
                                ) : (
                                    <div className="aspect-video bg-black/60 rounded-xl overflow-hidden relative border border-white/10 flex flex-col items-center justify-center text-center p-6">
                                        <div className="w-16 h-16 bg-cyan-500/20 rounded-full flex items-center justify-center mb-4 text-cyan-400">
                                            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                            </svg>
                                        </div>
                                        <p className="text-slate-300 text-sm mb-1 font-semibold">Video call ready</p>
                                        <p className="text-slate-500 text-xs mb-4">Both participants will join the same room</p>
                                        <button
                                            onClick={() => setMeetEmbedded(true)}
                                            className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl shadow-lg shadow-cyan-500/20 transition-all text-sm"
                                        >
                                            Join Video Call
                                        </button>
                                    </div>
                                )}

                                {/* Fallback: open in new tab */}
                                <div className="flex gap-2">
                                    {!meetEmbedded && (
                                        <a
                                            href={session.meet_link}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="flex-1 text-center py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-medium rounded-lg transition-colors"
                                        >
                                            Open in New Tab Instead
                                        </a>
                                    )}
                                    {meetEmbedded && (
                                        <button
                                            onClick={() => setMeetEmbedded(false)}
                                            className="flex-1 text-center py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-xs font-medium rounded-lg transition-colors"
                                        >
                                            Leave Call
                                        </button>
                                    )}
                                </div>

                                <p className="text-xs text-center text-slate-500">
                                    Both users share the same meeting room via Jitsi Meet.
                                </p>
                            </>
                        ) : session.meet_link ? (
                            /* Non-Jitsi fallback (e.g. Google Meet) — open externally */
                            <>
                                <a
                                    href={session.meet_link}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="block w-full text-center py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl shadow-lg shadow-cyan-500/20 transition-all"
                                >
                                    Open Meeting Link
                                </a>
                                <p className="text-xs text-center text-slate-500">
                                    Meeting will open in a new tab. Keep this tab open for tools.
                                </p>
                            </>
                        ) : (
                            <div className="aspect-video bg-black/40 rounded-xl flex items-center justify-center border border-white/10">
                                <p className="text-slate-500 text-sm">No meeting link available yet</p>
                            </div>
                        )}
                    </div>

                    {/* Session Details */}
                    <div className="glass-card p-6">
                        <h3 className="font-bold text-slate-300 mb-2">Session Type</h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${isCodingSession ? 'bg-blue-500/20 text-blue-300' : 'bg-blue-500/20 text-blue-300'}`}>
                            {session.session_type || 'Standard'}
                        </span>
                    </div>
                </div>

                {/* RIGHT: Tools Area */}
                <div className="lg:col-span-2">
                    {isCodingSession ? (
                        <div className="glass-card p-1 h-full flex flex-col min-h-[500px] relative overflow-hidden">
                            <div className="bg-[#1e1e1e] flex items-center justify-between px-4 py-2 rounded-t-lg">
                                <span className="text-xs font-bold text-slate-400">JAVASCRIPT COMPILER</span>
                                <button onClick={runCode} className="px-3 py-1 bg-green-600 hover:bg-green-500 text-white text-xs font-bold rounded flex items-center gap-1">
                                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                    Run Code
                                </button>
                            </div>
                            <textarea
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                className="flex-1 bg-[#1e1e1e] text-slate-300 font-mono text-sm p-4 outline-none resize-none border-b border-white/5"
                                spellCheck="false"
                            />
                            <div className="h-40 bg-[#1e1e1e] p-4 border-t border-white/5 font-mono text-sm">
                                <div className="text-xs font-bold text-slate-500 mb-2 uppercase">Output Terminal</div>
                                <pre className="text-green-400 whitespace-pre-wrap">{output}</pre>
                            </div>
                        </div>
                    ) : (
                        <div className="glass-card flex flex-col items-center justify-center h-full min-h-[400px] text-center p-10 space-y-6">
                            <div className="w-20 h-20 bg-cyan-500/10 rounded-full flex items-center justify-center text-cyan-400 mb-4">
                                <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                            </div>
                            <h2 className="text-2xl font-bold text-white">Standard Discussion Session</h2>
                            <p className="text-slate-400 max-w-md">
                                {meetEmbedded
                                    ? "Your video call is active on the left. Use this space for discussion notes."
                                    : "Click 'Join Video Call' on the left to start the meeting with your partner."
                                }
                            </p>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}
