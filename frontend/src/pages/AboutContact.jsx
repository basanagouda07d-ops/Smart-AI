import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sprout,
  Leaf,
  Cpu,
  ShieldCheck,
  Mail,
  Phone,
  MapPin,
  Send,
  CheckCircle2,
  ArrowRight,
  Database,
  Award,
  Users,
  AlertCircle
} from 'lucide-react';
import { submitSupportRequest } from '../services/api';
import { extractApiError } from '../context/AuthContext';

export default function AboutContact() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    farmAcreage: '',
    region: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      await submitSupportRequest(formData);
      setSubmitted(true);
      setFormData({
        fullName: '',
        email: '',
        phone: '',
        farmAcreage: '',
        region: '',
        message: ''
      });
    } catch (err) {
      console.error('Error submitting support inquiry:', err);
      setErrorMsg(extractApiError(err, 'Unable to submit your inquiry right now. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-16">

      {/* Page Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold uppercase tracking-wider shadow-sm">
          <Leaf className="w-3.5 h-3.5 text-emerald-600" /> Our Mission & Agricultural Vision
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
          Empowering Onion Farmers with Vision AI
        </h1>
        <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
          Bridging the gap between cutting-edge deep learning research and everyday field agronomy. We help smallholders and commercial onion growers detect diseases early, minimize synthetic chemical runoff, and safeguard harvests.
        </p>
      </div>

      {/* About Deep Learning Research Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        <div className="light-glass-card light-glass-card-hover rounded-3xl p-8 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <Cpu className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">Neural Vision Architecture</h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Our models leverage transfer learning with ResNet-50 and MobileNet convolutional backbones optimized to run efficiently on low-latency edge mobile browsers.
          </p>
        </div>

        <div className="light-glass-card light-glass-card-hover rounded-3xl p-8 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <Database className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">Augmented Field Datasets</h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Trained on thousands of curated allium foliar images subjected to gamma adjustments, rotational variances, and realistic shadow perturbations for robust field performance.
          </p>
        </div>

        <div className="light-glass-card light-glass-card-hover rounded-3xl p-8 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <Sprout className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">Sustainable Agronomy</h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            We prioritize biological controls such as *Trichoderma*, *Bacillus subtilis*, and neem extracts, helping farmers avoid unnecessary fungicide overdosing and resistance.
          </p>
        </div>

      </div>

      {/* Main Grid: Contact Form & Agronomy Hotline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">

        {/* Left Column: Interactive Contact Form (7 cols) */}
        <div className="lg:col-span-7 light-glass-card rounded-3xl p-8 space-y-6">
          <div className="border-b border-emerald-100 pb-4">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
              <Mail className="w-4 h-4" /> Direct Communication
            </span>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
              Contact Agronomy Support & Engineering Team
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Have field questions, need enterprise farm deployment, or want to contribute onion pathology datasets? Reach out below.
            </p>
          </div>

          {submitted ? (
            <div className="p-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3 animate-fadeIn">
              <div className="w-14 h-14 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-700 mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Message Dispatched!</h3>
              <p className="text-xs text-slate-600 max-w-sm mx-auto">
                Thank you for contacting AlliumAI. An agricultural specialist will review your inquiry and follow up within 24 hours.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="mt-2 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center gap-2.5 text-xs animate-fadeIn">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-slate-700 font-semibold">Your Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Patel"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-emerald-50/50 border border-emerald-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-700 font-semibold">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="farmer@domain.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-emerald-50/50 border border-emerald-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-slate-700 font-semibold">Phone / WhatsApp Number</label>
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-emerald-50/50 border border-emerald-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-700 font-semibold">Farm Size (Acres / Hectares)</label>
                  <input
                    type="text"
                    placeholder="e.g. 15 Acres"
                    value={formData.farmAcreage}
                    onChange={(e) => setFormData({ ...formData, farmAcreage: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-emerald-50/50 border border-emerald-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-700 font-semibold">Message & Field Query *</label>
                <textarea
                  rows="4"
                  required
                  placeholder="Describe your crop condition, symptoms observed, or how we can assist..."
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-emerald-50/50 border border-emerald-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full light-glow-btn py-3.5 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <span>Sending inquiry...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4 stroke-[2.5]" />
                    <span>Submit Agronomic Request</span>
                  </>
                )}
              </button>
            </form>
          )}

        </div>

        {/* Right Column: Agronomy Extension Office & Helplines (5 cols) */}
        <div className="lg:col-span-5 space-y-6">

          <div className="light-glass-card rounded-3xl p-6 space-y-5">
            <h3 className="text-lg font-bold text-slate-900 tracking-tight">
              Emergency Field Assistance
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              If an unknown blight or sudden leaf tipping is rapidly spreading through your onion plot, contact our rapid response agronomist desk.
            </p>

            <div className="space-y-3.5 pt-2">
              <div className="flex items-start gap-3.5 p-3 rounded-2xl bg-emerald-50/60 border border-emerald-200/70">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 flex-shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 font-medium">Farmer Helpline </div>
                  <div className="text-sm font-bold text-slate-900">+91 7795360201</div>
                  <div className="text-[10px] text-emerald-700 font-semibold">Monday - Saturday (9:00 AM - 6:00 PM)</div>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3 rounded-2xl bg-emerald-50/60 border border-emerald-200/70">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 flex-shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 font-medium">Email Advisory Desk</div>
                  <div className="text-sm font-bold text-slate-900">agriai456@gmail.com</div>
                  <div className="text-[10px] text-emerald-700 font-semibold">Response within 2 - 4 business hours</div>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3 rounded-2xl bg-emerald-50/60 border border-emerald-200/70">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 flex-shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 font-medium">Research Center & Test Plots</div>
                  <div className="text-sm font-bold text-slate-900">AlliumAI Technology Park</div>
                  <div className="text-[10px] text-slate-600">BGMIT Mudhol, Bagalkote, Karnataka, India</div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick CTA box */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-emerald-50 to-white border border-emerald-200 shadow-sm text-center space-y-3">
            <h4 className="text-base font-bold text-slate-900">Have a photo ready for diagnosis?</h4>
            <p className="text-xs text-slate-600">
              Run it through our high-accuracy convolutional vision model right now.
            </p>
            <button
              onClick={() => navigate('/detect')}
              className="light-glow-btn px-6 py-2.5 rounded-full text-xs font-bold text-white inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Go to Detection Lab</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
