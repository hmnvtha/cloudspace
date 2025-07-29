"use client"

import { useState, useEffect } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Eye, EyeOff, Mail, Lock, User, AlertCircle, Loader2, CheckCircle } from "lucide-react"
import AuthService from "../services/auth"
import "../styles/SignupPage.css"

const SignupPage = () => {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [verificationCode, setVerificationCode] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [needsVerification, setNeedsVerification] = useState(false)
  const [verificationMessage, setVerificationMessage] = useState("")
  const [resendLoading, setResendLoading] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    // Redirect if already authenticated
    if (AuthService.isUserAuthenticated()) {
      navigate("/dashboard")
    }
  }, [navigate])

  const validatePassword = (password) => {
    const minLength = password.length >= 8
    const hasUpper = /[A-Z]/.test(password)
    const hasLower = /[a-z]/.test(password)
    const hasNumber = /\d/.test(password)
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password)

    return {
      isValid: minLength && hasUpper && hasLower && hasNumber && hasSpecial,
      requirements: {
        minLength,
        hasUpper,
        hasLower,
        hasNumber,
        hasSpecial,
      },
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const passwordValidation = validatePassword(password)
      if (!passwordValidation.isValid) {
        throw new Error(
          "Password must be at least 8 characters and contain uppercase, lowercase, numbers, and special characters",
        )
      }

      const result = await AuthService.signup(name, email, password)
      if (result.needsVerification) {
        setNeedsVerification(true)
        setVerificationMessage(result.message)
      } else {
        navigate("/dashboard")
      }
    } catch (err) {
      setError(err.message || "Sign up failed")
    } finally {
      setLoading(false)
    }
  }

  const handleVerification = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      await AuthService.confirmSignUp(email, verificationCode)
      // After successful verification, log the user in
      await AuthService.login(email, password)
      navigate("/dashboard")
    } catch (err) {
      setError(err.message || "Verification failed")
    } finally {
      setLoading(false)
    }
  }

  const handleResendCode = async () => {
    setResendLoading(true)
    setError("")

    try {
      const message = await AuthService.resendConfirmationCode(email)
      setVerificationMessage(message)
    } catch (err) {
      setError(err.message || "Failed to resend code")
    } finally {
      setResendLoading(false)
    }
  }

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword)
  }

  const passwordValidation = validatePassword(password)

  return (
    <div className="signup-container">
      {/* Left Side - Cloud Storage Illustration */}
      <div className="signup-left">
        <div className="cloud-illustration">
          <div className="cloud-icon">
            <div className="small-cloud"></div>
          </div>
        </div>
        <h2 className="storage-title">Join Cloud Storage</h2>
        <p className="storage-subtitle">
          Create your account and start storing your files securely in the cloud with unlimited access powered by AWS.
        </p>
      </div>

      {/* Right Side - Signup Form */}
      <div className="signup-right">
        <div className="signup-form-container">
          {!needsVerification ? (
            <>
              <h1 className="signup-title">Create Account</h1>
              <p className="signup-subtitle">Sign up to get started with your cloud storage</p>

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <div className="input-wrapper">
                    <User size={16} className="input-icon" />
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      disabled={loading}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <div className="input-wrapper">
                    <Mail size={16} className="input-icon" />
                    <input
                      type="email"
                      className="form-input"
                      placeholder="your@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={loading}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div className="input-wrapper">
                    <Lock size={16} className="input-icon" />
                    <input
                      type={showPassword ? "text" : "password"}
                      className="form-input"
                      placeholder="Create a strong password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={loading}
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={togglePasswordVisibility}
                      disabled={loading}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  {password && (
                    <div className="password-requirements">
                      <div className={`requirement ${passwordValidation.requirements.minLength ? "met" : ""}`}>
                        <CheckCircle size={12} />
                        At least 8 characters
                      </div>
                      <div className={`requirement ${passwordValidation.requirements.hasUpper ? "met" : ""}`}>
                        <CheckCircle size={12} />
                        One uppercase letter
                      </div>
                      <div className={`requirement ${passwordValidation.requirements.hasLower ? "met" : ""}`}>
                        <CheckCircle size={12} />
                        One lowercase letter
                      </div>
                      <div className={`requirement ${passwordValidation.requirements.hasNumber ? "met" : ""}`}>
                        <CheckCircle size={12} />
                        One number
                      </div>
                      <div className={`requirement ${passwordValidation.requirements.hasSpecial ? "met" : ""}`}>
                        <CheckCircle size={12} />
                        One special character
                      </div>
                    </div>
                  )}
                </div>

                {error && (
                  <div className="error-message">
                    <AlertCircle size={16} />
                    {error}
                  </div>
                )}

                <button type="submit" className="signup-button" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 size={16} className="spinning" />
                      Creating Account...
                    </>
                  ) : (
                    "Create Account"
                  )}
                </button>
              </form>

              <p className="login-link">
                Already have an account? <Link to="/">Sign in</Link>
              </p>
            </>
          ) : (
            <>
              <h1 className="signup-title">Verify Your Email</h1>
              <p className="signup-subtitle">{verificationMessage}</p>
              <p className="signup-subtitle">
                Enter the verification code sent to <strong>{email}</strong>
              </p>

              <form onSubmit={handleVerification}>
                <div className="form-group">
                  <label className="form-label">Verification Code</label>
                  <div className="input-wrapper">
                    <Lock size={16} className="input-icon" />
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Enter 6-digit code"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      required
                      disabled={loading}
                      maxLength={6}
                    />
                  </div>
                </div>

                {error && (
                  <div className="error-message">
                    <AlertCircle size={16} />
                    {error}
                  </div>
                )}

                <button type="submit" className="signup-button" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 size={16} className="spinning" />
                      Verifying...
                    </>
                  ) : (
                    "Verify Email"
                  )}
                </button>
              </form>

              <div className="verification-actions">
                <p>Didn't receive the code?</p>
                <button type="button" className="resend-button" onClick={handleResendCode} disabled={resendLoading}>
                  {resendLoading ? (
                    <>
                      <Loader2 size={14} className="spinning" />
                      Sending...
                    </>
                  ) : (
                    "Resend Code"
                  )}
                </button>
              </div>

              <p className="login-link">
                <button
                  type="button"
                  className="link-button"
                  onClick={() => {
                    setNeedsVerification(false)
                    setVerificationCode("")
                    setError("")
                  }}
                >
                  Back to sign up
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default SignupPage
