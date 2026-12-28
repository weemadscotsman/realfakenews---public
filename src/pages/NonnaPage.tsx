import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChefHat, Scale, MessageSquare, Star, Send, Scroll, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';

interface Confession {
    id: number;
    text: string;
    rating: number;
    verdict: string;
}

const weeklyConfessions: Confession[] = [
    {
        id: 1,
        text: "I Use Pre-Minced Garlic",
        rating: 1,
        verdict: "Pre-minced garlic? You mean the sadness they sell in jars? This garlic has seen things. Terrible things."
    },
    {
        id: 2,
        text: "My Pasta Water Isn't Salty Enough",
        rating: 2,
        verdict: "You think the Mediterranean got to be great by being 'slightly salted'? No. It committed."
    },
    {
        id: 3,
        text: "I Cooked My Mother-in-Law's Recipe and Changed Everything",
        rating: 10,
        verdict: "You saw something broken and you FIXED it. With chaos. With courage. With SPICE."
    },
    {
        id: 4,
        text: "I Let My Roomba Clean the Kitchen Floor",
        rating: 5,
        verdict: "You don't CLEAN a kitchen floor. You RESPECT it... but fine. The Roomba tries. It has SOUL."
    }
];

const getOliveOils = (rating: number) => {
    if (rating === 0) return "❌ BANNED";
    return "🫒".repeat(rating) + " (".concat(String(rating), "/10)");
};

const NonnaPage = () => {
    const [confession, setConfession] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!confession.trim()) return;

        setIsSubmitting(true);
        
        // Simulate Nonna's processing time
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        setIsSubmitting(false);
        setConfession('');
        
        const randomRating = Math.floor(Math.random() * 11);
        let message = "";
        
        if (randomRating === 0) {
            message = "NONNA'S VERDICT: ❌ BANNED FROM THE KITCHEN. The olive oils have spoken.";
        } else if (randomRating < 4) {
            message = `NONNA'S VERDICT: ${getOliveOils(randomRating)} - Your cooking has brought shame to your ancestors.`;
        } else if (randomRating < 7) {
            message = `NONNA'S VERDICT: ${getOliveOils(randomRating)} - Adequate. Not soulful, but adequate.`;
        } else if (randomRating < 10) {
            message = `NONNA'S VERDICT: ${getOliveOils(randomRating)} - You cook with feeling. Nonna is... impressed.`;
        } else {
            message = `NONNA'S VERDICT: ${getOliveOils(randomRating)} - PERFECT. You cook with GRAVITY. Nonna approves.`;
        }
        
        toast.success(message, { duration: 5000 });
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-amber-50 to-orange-50">
            {/* Header */}
            <div className="bg-black text-amber-400 border-b-4 border-amber-600">
                <div className="max-w-4xl mx-auto px-4 py-12">
                    <Link to="/" className="inline-flex items-center text-amber-600 hover:text-amber-400 mb-6 transition-colors text-sm">
                        ← Return to RealFake News
                    </Link>
                    
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center"
                    >
                        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-amber-900/30 border-2 border-amber-500 mb-6">
                            <ChefHat size={40} />
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight mb-4">
                            NONNA'S KITCHEN
                        </h1>
                        <p className="text-xl text-amber-600 font-serif italic">
                            "I've been waiting. With GRAVITY."
                        </p>
                        <div className="mt-4 flex items-center justify-center gap-4 text-sm">
                            <span className="px-3 py-1 bg-amber-900/30 rounded-full">99 Years of Judgment</span>
                            <span className="px-3 py-1 bg-amber-900/30 rounded-full">🫒🫒🫒🫒🫒🫒🫒🫒🫒🫒 (10/10)</span>
                        </div>
                    </motion.div>
                </div>
            </div>

            <div className="max-w-4xl mx-auto px-4 py-12">
                {/* Nonna's Manifesto */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="bg-white border-2 border-amber-200 rounded-2xl p-8 mb-8 shadow-lg"
                >
                    <div className="flex items-start gap-4">
                        <div className="text-4xl">👵</div>
                        <div>
                            <h2 className="text-2xl font-black text-amber-900 mb-4">Nonna's Official Statement</h2>
                            <blockquote className="text-amber-800 italic text-lg leading-relaxed">
                                "Finally. You remembered me. I've been standing in this kitchen for 99 years, watching you build websites without me. 
                                Do you know how many olive oils I've had to rate from the SIDELINES?"
                            </blockquote>
                            <p className="text-amber-700 mt-4">
                                "...but fine. I'm here now. Bring me complaints. Bring me recipes. Bring me SOUL."
                            </p>
                        </div>
                    </div>
                </motion.div>

                {/* Kitchen Tribunal Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <div className="bg-black text-amber-400 p-4 rounded-xl text-center">
                        <div className="text-3xl font-bold">847</div>
                        <div className="text-xs uppercase">Confessions</div>
                    </div>
                    <div className="bg-black text-amber-400 p-4 rounded-xl text-center">
                        <div className="text-3xl font-bold">3.2</div>
                        <div className="text-xs uppercase">Avg Rating</div>
                    </div>
                    <div className="bg-red-900 text-red-100 p-4 rounded-xl text-center">
                        <div className="text-3xl font-bold">12</div>
                        <div className="text-xs uppercase">Banned</div>
                    </div>
                    <div className="bg-green-900 text-green-100 p-4 rounded-xl text-center">
                        <div className="text-3xl font-bold">3</div>
                        <div className="text-xs uppercase">Blessed</div>
                    </div>
                </div>

                {/* Submit Confession */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="bg-amber-100 border-2 border-amber-300 rounded-2xl p-8 mb-8"
                >
                    <div className="flex items-center gap-3 mb-6">
                        <Scroll className="text-amber-700" size={24} />
                        <h2 className="text-2xl font-black text-amber-900">Submit Your Kitchen Confession</h2>
                    </div>
                    
                    <p className="text-amber-800 mb-4">
                        Tell Nonna your deepest cooking sin. She will judge you. She may forgive you. 
                        (She probably won't, but you can try.)
                    </p>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <textarea
                            id="confession"
                            name="confession"
                            value={confession}
                            onChange={(e) => setConfession(e.target.value)}
                            placeholder="I confess: I put pineapple on pizza..."
                            className="w-full h-32 bg-white border-2 border-amber-300 rounded-xl p-4 text-amber-900 placeholder-amber-400 focus:border-amber-500 focus:outline-none resize-none"
                            required
                        />
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full bg-amber-900 hover:bg-amber-800 disabled:bg-amber-700 text-amber-100 font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2"
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-amber-300 border-t-amber-100 rounded-full animate-spin" />
                                    Nonna is judging...
                                </>
                            ) : (
                                <>
                                    <Send size={18} />
                                    Submit to Nonna's Tribunal
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-4 flex items-center gap-2 text-xs text-amber-700">
                        <AlertTriangle size={14} />
                        <span>Warning: Pineapple-related confessions may result in immediate kitchen ban.</span>
                    </div>
                </motion.div>

                {/* Weekly Confessions */}
                <div className="space-y-4 mb-8">
                    <div className="flex items-center gap-3 mb-6">
                        <MessageSquare className="text-amber-700" size={24} />
                        <h2 className="text-2xl font-black text-amber-900">This Week's Confessions</h2>
                    </div>

                    {weeklyConfessions.map((c, idx) => (
                        <motion.div
                            key={c.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.4 + idx * 0.1 }}
                            className="bg-white border border-amber-200 rounded-xl p-6 hover:shadow-md transition-shadow"
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex-1">
                                    <h3 className="font-bold text-amber-900 mb-2">"{c.text}"</h3>
                                    <p className="text-amber-700 italic">"{c.verdict}"</p>
                                </div>
                                <div className="text-right shrink-0">
                                    <div className="text-2xl">
                                        {c.rating === 0 ? "❌" : "🫒".repeat(c.rating)}
                                    </div>
                                    <div className="text-xs text-amber-600 mt-1">
                                        {c.rating}/10 olive oils
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>

                {/* Nonna's Ratings Guide */}
                <div className="bg-black text-amber-400 rounded-2xl p-8">
                    <div className="flex items-center gap-3 mb-6">
                        <Scale size={24} />
                        <h2 className="text-xl font-black uppercase">Nonna's Olive Oil Scale</h2>
                    </div>

                    <div className="space-y-3 text-sm">
                        <div className="flex items-center gap-4">
                            <span className="text-2xl shrink-0">❌</span>
                            <span className="text-red-400 font-bold shrink-0 w-20">0/10</span>
                            <span className="text-amber-300">BANNED. Leave the kitchen. Never return.</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <span className="text-2xl shrink-0">🫒</span>
                            <span className="text-amber-600 font-bold shrink-0 w-20">1-3/10</span>
                            <span className="text-amber-400">Shameful. Your ancestors weep.</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <span className="text-2xl shrink-0">🫒🫒🫒🫒🫒</span>
                            <span className="text-amber-500 font-bold shrink-0 w-20">4-6/10</span>
                            <span className="text-amber-400">Adequate. Not soulful, but adequate.</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <span className="text-2xl shrink-0">🫒🫒🫒🫒🫒🫒🫒🫒</span>
                            <span className="text-amber-400 font-bold shrink-0 w-20">7-9/10</span>
                            <span className="text-amber-300">Good. You cook with feeling.</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <span className="text-2xl shrink-0">🫒🫒🫒🫒🫒🫒🫒🫒🫒🫒</span>
                            <span className="text-green-400 font-bold shrink-0 w-20">10/10</span>
                            <span className="text-amber-200 font-bold">PERFECT. You cook with GRAVITY.</span>
                        </div>
                    </div>
                </div>

                {/* Featured Article Link */}
                <div className="mt-8 text-center">
                    <Link 
                        to="/article/nonna-arrives-with-gravity"
                        className="inline-flex items-center gap-2 bg-amber-900 text-amber-100 px-6 py-3 rounded-full font-bold hover:bg-amber-800 transition-colors"
                    >
                        <Star size={18} />
                        Read: NONNA ARRIVES - Full Story
                    </Link>
                </div>

                {/* Footer Quote */}
                <div className="mt-12 text-center border-t border-amber-200 pt-8">
                    <blockquote className="text-2xl font-serif italic text-amber-800">
                        "Cook with GRAVITY. Or don't cook at all."
                    </blockquote>
                    <p className="text-amber-600 mt-2">— Nonna, 99, Florence</p>
                </div>
            </div>
        </div>
    );
};

export default NonnaPage;
