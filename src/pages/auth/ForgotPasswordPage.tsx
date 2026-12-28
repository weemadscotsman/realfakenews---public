import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, ArrowLeft, AlertTriangle, Key } from 'lucide-react';
import { toast } from 'sonner';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsSubmitting(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setIsSubmitting(false);
    setSubmitted(true);
    toast.success('Reset instructions sent to your secure channel');
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-4 py-12">
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `repeating-linear-gradient(
            0deg,
            transparent,
            transparent 2px,
            #00ff41 2px,
            #00ff41 4px
          )`,
        }} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#00ff41]/10 border border-[#00ff41]/30 mb-4"
          >
            <Key className="w-8 h-8 text-[#00ff41]" />
          </motion.div>
          <h1 className="font-display text-3xl font-bold text-white mb-2">
            Passcode Recovery
          </h1>
          <p className="text-gray-400">
            Enter your credentials to receive reset instructions
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-[#111] border border-[#00ff41]/20 rounded-xl p-8">
          {!submitted ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Email */}
              <div>
                <label className="block text-sm font-mono text-[#00ff41] mb-2">
                  EMAIL_ADDRESS
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#0a0a0a] border border-gray-800 rounded-lg py-3 pl-10 pr-4 text-white placeholder-gray-600 focus:border-[#00ff41] focus:outline-none transition-colors font-mono"
                    placeholder="agent@rfns.intel"
                    required
                  />
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-[#00ff41] hover:bg-[#00ff41]/90 disabled:bg-gray-800 text-black font-bold py-4 rounded-lg transition-all flex items-center justify-center gap-2 font-mono"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                    TRANSMITTING...
                  </>
                ) : (
                  <>
                    <Key className="w-5 h-5" />
                    REQUEST_RESET
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="text-center py-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-16 h-16 bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4"
              >
                <Key className="w-8 h-8 text-[#00ff41]" />
              </motion.div>
              <h3 className="text-white font-bold text-lg mb-2">Request Received</h3>
              <p className="text-gray-400 text-sm mb-6">
                If your clearance is valid, reset instructions have been transmitted to your secure channel.
              </p>
              <p className="text-[#00ff41] text-xs font-mono">
                Check your inbox. The microwave is watching.
              </p>
            </div>
          )}

          {/* Back Link */}
          <div className="mt-6 pt-6 border-t border-gray-800 text-center">
            <Link
              to="/signin"
              className="inline-flex items-center gap-2 text-gray-500 hover:text-[#00ff41] transition-colors text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to Sign In
            </Link>
          </div>
        </div>

        {/* Security Notice */}
        <div className="mt-6 flex items-start gap-3 text-gray-500 text-sm">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 text-yellow-500" />
          <p>
            For security reasons, reset links expire after 24 hours. 
            Multiple failed attempts will be reported to Unit 404.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
