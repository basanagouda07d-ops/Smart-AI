import React, { useState, useEffect } from 'react';
import {
  Star,
  MessageSquare,
  Send,
  CheckCircle2,
  ThumbsUp,
  User,
  ShieldCheck,
  Sparkles,
  MapPin,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { submitFeedback, getFeedbacks } from '../services/api';
import { extractApiError } from '../context/AuthContext';

export default function FeedbackSection() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [avgRating, setAvgRating] = useState(0);
  const [loading, setLoading] = useState(true);

  // Form state
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [roleOrFarm, setRoleOrFarm] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showFormModal, setShowFormModal] = useState(false);

  const fetchFeedbacks = async () => {
    setLoading(true);
    try {
      const data = await getFeedbacks();
      if (data && data.feedbacks) {
        setFeedbacks(data.feedbacks);
        setTotalCount(data.total || 0);
        setAvgRating(data.total > 0 ? (data.averageRating || 0) : 0);
      }
    } catch (err) {
      console.error('Error fetching reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userName.trim() || !comment.trim()) {
      setErrorMsg('Please enter your name and a review comment.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      const payload = {
        userName: userName.trim(),
        userEmail: userEmail.trim(),
        rating: Number(rating),
        comment: comment.trim(),
        roleOrFarm: roleOrFarm.trim() || 'Verified Grower',
        source: 'home_page'
      };

      const res = await submitFeedback(payload);
      if (res && res.success) {
        setSubmitted(true);
        setUserName('');
        setUserEmail('');
        setComment('');
        setRoleOrFarm('');
        setRating(5);
        fetchFeedbacks(); // refresh list with new review
      }
    } catch (err) {
      console.error('Error submitting feedback:', err);
      setErrorMsg(extractApiError(err, 'Failed to submit review. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      {/* Header & Metrics Banner */}
      <div className="relative rounded-3xl p-8 sm:p-12 overflow-hidden bg-gradient-to-r from-[#05170d] via-[#092918] to-[#04140a] border border-emerald-500/30 shadow-[0_0_50px_rgba(16,185,129,0.12)]">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-wider border border-emerald-500/30">
              <Sparkles className="w-3.5 h-3.5" /> Grower Community & Field Reviews
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Trusted by Farmers, Agronomists & Researchers
            </h2>
            <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
              Real feedback from onion growers across India who rely on AgriAI to safeguard allium harvests, prevent foliar blight epidemics, and reduce fungicide costs.
            </p>

            {/* Quick Rating Summary */}
            {totalCount > 0 ? (
              <div className="flex items-center gap-6 pt-2 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="text-4xl font-black text-white tracking-tight">{Number(avgRating || 0).toFixed(1)}</div>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1 text-amber-400">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-4 h-4 ${star <= Math.round(avgRating) ? 'fill-amber-400 text-amber-400' : 'text-gray-600'}`}
                        />
                      ))}
                    </div>
                    <div className="text-xs text-gray-400 font-medium">
                      Based on <span className="text-emerald-400 font-bold">{totalCount}</span> verified {totalCount === 1 ? 'review' : 'reviews'}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-gray-400 pt-1">
                No reviews submitted yet — be the first grower to share your field experience.
              </p>
            )}
          </div>

          {/* Action Callout */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 rounded-2xl bg-[#031309]/90 border border-emerald-500/30 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-[0_0_20px_rgba(34,197,94,0.3)]">
              <MessageSquare className="w-7 h-7 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Have you used AgriAI?</h3>
              <p className="text-xs text-gray-400 mt-1 max-w-xs">
                Share your field diagnostic experience. Your reviews help our deep learning neural network improve for all growers.
              </p>
            </div>
            <button
              onClick={() => setShowFormModal(true)}
              className="w-full glow-btn py-3 rounded-xl font-bold text-sm text-black flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(34,197,94,0.3)]"
            >
              <Star className="w-4 h-4 fill-black stroke-black" />
              <span>Write a Review</span>
            </button>
          </div>
        </div>
      </div>

      {/* Reviews Cards Grid - only shown once users submit reviews */}
      {feedbacks.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
                <span>Recent Grower Testimonials</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono">
                  {feedbacks.length} {feedbacks.length === 1 ? 'Review' : 'Reviews'}
                </span>
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">Real field insights from verified allium cultivators</p>
            </div>

            <button
              onClick={fetchFeedbacks}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
              title="Refresh Reviews"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {feedbacks.map((fb) => (
              <div
                key={fb.id}
                className="glass-panel glass-card-hover rounded-3xl p-6 border border-emerald-500/20 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Rating Stars & Source */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-amber-400">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-3.5 h-3.5 ${star <= fb.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-700'}`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-mono text-emerald-400/80 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                      {fb.source === 'detection_result' ? 'Scan Verified' : 'Farmer Review'}
                    </span>
                  </div>

                  {/* Comment */}
                  <p className="text-xs sm:text-sm text-gray-200 leading-relaxed italic">
                    "{fb.comment}"
                  </p>
                </div>

                {/* Reviewer Details */}
                <div className="pt-3 border-t border-emerald-500/15 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-green-700 text-white font-bold text-xs flex items-center justify-center flex-shrink-0 shadow-xs">
                    {(fb.userName || 'G').charAt(0).toUpperCase()}
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="text-xs font-bold text-white truncate">{fb.userName}</h4>
                    <p className="text-[11px] text-gray-400 truncate flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-emerald-500 flex-shrink-0" />
                      <span>{fb.roleOrFarm || 'Verified Grower'}</span>
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Review Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="glass-panel bg-[#06180e]/95 border border-emerald-500/40 rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl relative">
            <button
              onClick={() => {
                setShowFormModal(false);
                setSubmitted(false);
                setErrorMsg('');
              }}
              className="absolute top-5 right-5 text-gray-400 hover:text-white p-1 rounded-xl bg-white/5 transition-colors cursor-pointer"
            >
              ✕
            </button>

            {submitted ? (
              <div className="text-center py-8 space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-black text-white">Review Published!</h3>
                <p className="text-xs text-gray-300 max-w-sm mx-auto leading-relaxed">
                  Thank you for reviewing AgriAI. Your feedback has been recorded and is now visible on the platform.
                </p>
                <button
                  onClick={() => {
                    setShowFormModal(false);
                    setSubmitted(false);
                  }}
                  className="px-6 py-2.5 rounded-xl glow-btn font-bold text-xs text-black cursor-pointer"
                >
                  Close & View Reviews
                </button>
              </div>
            ) : (
              <>
                <div className="border-b border-emerald-500/20 pb-4">
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" /> Share Your Experience
                  </span>
                  <h3 className="text-xl font-bold text-white tracking-tight mt-1">
                    Review AgriAI Onion Diagnostics
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">
                    How was your disease detection experience? Rate our accuracy and advice.
                  </p>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 flex items-center gap-2 text-xs">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                  {/* Star Rating Selector */}
                  <div className="space-y-1.5">
                    <label className="text-gray-300 font-semibold block">Your Overall Rating *</label>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          type="button"
                          key={star}
                          onClick={() => setRating(star)}
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          className="p-1 cursor-pointer transition-transform hover:scale-110"
                        >
                          <Star
                            className={`w-7 h-7 ${(hoverRating || rating) >= star
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-gray-600'
                              }`}
                          />
                        </button>
                      ))}
                      <span className="text-xs font-bold text-amber-300 ml-2">
                        {rating === 5 ? '5.0 - Excellent' : rating === 4 ? '4.0 - Very Good' : rating === 3 ? '3.0 - Good' : rating === 2 ? '2.0 - Fair' : '1.0 - Poor'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-gray-300 font-semibold">Your Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="Enter your name"
                        value={userName}
                        onChange={(e) => setUserName(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-[#031309] border border-emerald-500/30 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-400"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-gray-300 font-semibold">Email Address (Optional)</label>
                      <input
                        type="email"
                        placeholder="farmer@domain.com"
                        value={userEmail}
                        onChange={(e) => setUserEmail(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-[#031309] border border-emerald-500/30 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-400"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-gray-300 font-semibold">Role or Farm Location</label>
                    <input
                      type="text"
                      placeholder="e.g. Onion Farmer • 15 Acres (Bagalkote)"
                      value={roleOrFarm}
                      onChange={(e) => setRoleOrFarm(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#031309] border border-emerald-500/30 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-gray-300 font-semibold">Your Review & Comments *</label>
                    <textarea
                      rows="3"
                      required
                      placeholder="Tell us about your diagnostic results, ease of use, or treatment protocols..."
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#031309] border border-emerald-500/30 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-400"
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full glow-btn py-3 rounded-xl font-bold text-sm text-black flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(34,197,94,0.3)]"
                  >
                    {submitting ? (
                      <span>Publishing Review...</span>
                    ) : (
                      <>
                        <Send className="w-4 h-4 stroke-[2.5]" />
                        <span>Submit Grower Review</span>
                      </>
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
