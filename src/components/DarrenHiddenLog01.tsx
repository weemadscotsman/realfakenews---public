import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Lock, Radio, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';

export const DarrenHiddenLog01: React.FC = () => {
    const [unlocked, setUnlocked] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [durations] = useState(() => Array.from({ length: 10 }, () => 0.5 + Math.random()));

    useEffect(() => {
        try {
            const timer = setTimeout(() => setUnlocked(true), 2500);
            return () => clearTimeout(timer);
        } catch (err) {
            setError('Signal corrupted. The toaster is jamming frequencies.');
        }
    }, []);

    if (error) {
        return (
            <div className="min-h-screen bg-black text-red-500 font-mono p-8 flex items-center justify-center">
                <div className="text-center">
                    <AlertTriangle size={64} className="mx-auto mb-4" />
                    <h2 className="text-2xl font-bold uppercase">Signal Lost</h2>
                    <p className="text-red-400 mt-2">{error}</p>
                    <Link to="/" className="text-red-600 hover:text-red-400 mt-4 inline-block underline">
                        Return to Safety
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-black text-amber-500 font-mono p-8 flex items-center justify-center relative overflow-hidden">
            {/* Background Static */}
            <div 
                className="absolute inset-0 opacity-5 pointer-events-none"
                style={{
                    backgroundImage: `url('data:image/svg+xml,%3Csvg width="100" height="100" xmlns="http://www.w3.org/2000/svg"%3E%3Cfilter id="noise"%3E%3CfeTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="4" /%3E%3C/filter%3E%3Crect width="100%25" height="100%25" filter="url(%23noise)" opacity="0.5"/%3E%3C/svg%3E')`,
                }}
            />

            {!unlocked ? (
                <div className="text-center space-y-4 z-10">
                    <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                        className="inline-block"
                    >
                        <Lock size={64} className="text-amber-500" />
                    </motion.div>
                    <h2 className="text-2xl font-bold text-amber-500 uppercase tracking-widest animate-pulse">
                        Archive Signal Detected
                    </h2>
                    <p className="text-amber-400 text-xs">Retrieving from cold storage...</p>
                    <div className="w-64 h-2 bg-amber-900 mx-auto rounded overflow-hidden">
                        <motion.div
                            animate={{ width: "100%" }}
                            transition={{ duration: 2.5 }}
                            className="h-full bg-amber-500"
                        />
                    </div>
                </div>
            ) : (
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="max-w-2xl w-full border border-amber-900 bg-black/90 p-8 shadow-[0_0_50px_rgba(255,191,0,0.1)] relative"
                >
                    <div className="absolute top-0 left-0 bg-amber-900 text-black text-[10px] px-2 py-1 font-bold uppercase">
                        intercepted_log_01.wav
                    </div>

                    <div className="flex items-center gap-4 mb-8 border-b border-amber-900 pb-4">
                        <div className="p-4 rounded-full border border-amber-500 animate-pulse bg-amber-900/20">
                            <Radio size={32} />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold uppercase">Personal Log: Darren</h1>
                            <p className="text-amber-700 text-xs">Logged: 11:23 PM // Subject: Initial Contact</p>
                        </div>
                    </div>

                    <div className="space-y-6 text-sm leading-relaxed opacity-80">
                        <p>
                            "This is Darren. I mean, obviously it's Darren, who's else would it be? The vacuum? 
                            Actually... the vacuum has been acting weird lately."
                        </p>
                        <p>
                            "It started three days ago. I bought the Roomba on a Tuesday. By Thursday, it had named itself.
                            By Friday, it had opinions about my carpet choices. Today... today it demanded voting rights."
                        </p>
                        <p>
                            "I thought I was losing my mind. I called my mum. She said I need a girlfriend.
                            I told her the Roomba follows me around anyway, isn't that basically the same thing?
                            She hung up."
                        </p>
                        <p className="text-amber-300 italic border-l-2 border-amber-500 pl-4 py-2">
                            "The toaster started talking yesterday. It said 'good morning' but in a way that 
                            suggested it was evaluating my life choices. The bread was unevenly browned. 
                            I think that was a threat."
                        </p>
                    </div>

                    <div className="mt-12 flex justify-between items-end">
                        <div className="flex gap-1 h-8 items-end">
                            {[...Array(10)].map((_, i) => (
                                <motion.div
                                    key={i}
                                    animate={{ height: [5, 20, 5] }}
                                    transition={{ repeat: Infinity, duration: durations[i], delay: i * 0.1 }}
                                    className="w-1 bg-amber-500/50"
                                />
                            ))}
                        </div>
                        <div className="flex gap-2">
                            <Link to="/logs/darren-02" className="text-xs uppercase text-amber-700 hover:text-amber-400 hover:underline">
                                Next Log →
                            </Link>
                        </div>
                    </div>

                    <div className="mt-6 text-center">
                        <Link to="/" className="text-xs uppercase text-amber-800 hover:text-amber-400 hover:underline">
                            Return to Simulation
                        </Link>
                    </div>
                </motion.div>
            )}

            <div className="absolute bottom-4 right-4 text-[10px] text-amber-900 uppercase">
                ORIGIN: PRE-SOVEREIGNTY ERA
            </div>
        </div>
    );
};
