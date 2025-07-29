import { Amplify } from "aws-amplify"
import {
  signIn,
  signUp,
  confirmSignUp,
  signOut,
  getCurrentUser,
  fetchAuthSession,
  resendSignUpCode,
  resetPassword,
  confirmResetPassword,
} from "aws-amplify/auth"
import awsconfig from "../aws-exports"

// Configure Amplify
Amplify.configure(awsconfig)

class AuthService {
  constructor() {
    this.currentUser = null
    this.isAuthenticated = false
    this.checkAuthStatus()
  }

  async checkAuthStatus() {
    try {
      const user = await getCurrentUser()
      this.currentUser = user
      this.isAuthenticated = true
      console.log("User is authenticated:", user.username)
    } catch (error) {
      this.currentUser = null
      this.isAuthenticated = false
      console.log("User is not authenticated")
    }
  }

  async login(email, password) {
    try {
      if (!email || !password) {
        throw new Error("Email and password are required")
      }

      console.log("Attempting to sign in user:", email)

      const { isSignedIn, nextStep } = await signIn({
        username: email,
        password: password,
      })

      if (isSignedIn) {
        // Get the current user after successful sign in
        const user = await getCurrentUser()
        this.currentUser = user
        this.isAuthenticated = true
        console.log("Sign in successful:", user.username)
        return user
      } else {
        // Handle additional steps if needed
        console.log("Sign in requires additional steps:", nextStep)
        throw new Error("Sign in requires additional verification")
      }
    } catch (error) {
      console.error("Sign in error:", error)

      // Handle common Cognito errors with user-friendly messages
      let errorMessage = error.message

      switch (error.name) {
        case "UserNotConfirmedException":
          errorMessage = "Please check your email and confirm your account before signing in."
          break
        case "NotAuthorizedException":
          errorMessage = "Invalid email or password. Please try again."
          break
        case "UserNotFoundException":
          errorMessage = "No account found with this email address."
          break
        case "TooManyRequestsException":
          errorMessage = "Too many failed attempts. Please try again later."
          break
        case "InvalidParameterException":
          errorMessage = "Please enter a valid email address and password."
          break
        default:
          errorMessage = error.message || "Sign in failed. Please try again."
      }

      throw new Error(errorMessage)
    }
  }

  async signup(name, email, password) {
    try {
      if (!name || !email || !password) {
        throw new Error("All fields are required")
      }

      if (password.length < 8) {
        throw new Error("Password must be at least 8 characters long")
      }

      console.log("Attempting to sign up user:", email)

      const { isSignUpComplete, userId, nextStep } = await signUp({
        username: email,
        password: password,
        options: {
          userAttributes: {
            email: email,
            name: name,
          },
          autoSignIn: true,
        },
      })

      console.log("Sign up response:", { isSignUpComplete, userId, nextStep })

      if (isSignUpComplete) {
        // Auto sign in was successful
        const user = await getCurrentUser()
        this.currentUser = user
        this.isAuthenticated = true

        return {
          user: user,
          needsVerification: false,
          message: "Account created and signed in successfully!",
        }
      } else {
        // User needs to confirm their email
        return {
          user: { username: email, userId },
          needsVerification: true,
          message: "Please check your email for a verification code to complete your registration.",
        }
      }
    } catch (error) {
      console.error("Sign up error:", error)

      let errorMessage = error.message

      switch (error.name) {
        case "UsernameExistsException":
          errorMessage = "An account with this email already exists. Please try signing in instead."
          break
        case "InvalidPasswordException":
          errorMessage =
            "Password must be at least 8 characters and contain uppercase, lowercase, numbers, and special characters."
          break
        case "InvalidParameterException":
          errorMessage = "Please enter a valid email address."
          break
        case "TooManyRequestsException":
          errorMessage = "Too many requests. Please try again later."
          break
        default:
          errorMessage = error.message || "Account creation failed. Please try again."
      }

      throw new Error(errorMessage)
    }
  }

  async confirmSignUp(email, code) {
    try {
      if (!email || !code) {
        throw new Error("Email and verification code are required")
      }

      console.log("Confirming sign up for:", email)

      const { isSignUpComplete, nextStep } = await confirmSignUp({
        username: email,
        confirmationCode: code,
      })

      if (isSignUpComplete) {
        console.log("Email confirmation successful")
        return true
      } else {
        console.log("Additional steps required:", nextStep)
        throw new Error("Email confirmation requires additional steps")
      }
    } catch (error) {
      console.error("Confirm sign up error:", error)

      let errorMessage = error.message

      switch (error.name) {
        case "CodeMismatchException":
          errorMessage = "Invalid verification code. Please check your email and try again."
          break
        case "ExpiredCodeException":
          errorMessage = "Verification code has expired. Please request a new one."
          break
        case "TooManyFailedAttemptsException":
          errorMessage = "Too many failed attempts. Please request a new verification code."
          break
        default:
          errorMessage = error.message || "Email verification failed. Please try again."
      }

      throw new Error(errorMessage)
    }
  }

  async resendConfirmationCode(email) {
    try {
      await resendSignUpCode({ username: email })
      return "Verification code sent to your email"
    } catch (error) {
      console.error("Resend confirmation code error:", error)
      throw new Error("Failed to resend verification code")
    }
  }

  async logout() {
    try {
      await signOut()
      this.currentUser = null
      this.isAuthenticated = false
      console.log("Sign out successful")
    } catch (error) {
      console.error("Sign out error:", error)
      // Even if sign out fails, clear local state
      this.currentUser = null
      this.isAuthenticated = false
    }
  }

  async resetPassword(email) {
    try {
      const { nextStep } = await resetPassword({ username: email })
      console.log("Password reset initiated:", nextStep)
      return "Password reset code sent to your email"
    } catch (error) {
      console.error("Reset password error:", error)
      throw new Error("Failed to initiate password reset")
    }
  }

  async confirmResetPassword(email, code, newPassword) {
    try {
      await confirmResetPassword({
        username: email,
        confirmationCode: code,
        newPassword: newPassword,
      })
      return "Password reset successful"
    } catch (error) {
      console.error("Confirm reset password error:", error)
      throw new Error("Failed to reset password")
    }
  }

  getCurrentUser() {
    return this.currentUser
  }

  isUserAuthenticated() {
    return this.isAuthenticated && !!this.currentUser
  }

  getUserId() {
    return this.currentUser?.userId || this.currentUser?.username || null
  }

  getUserName() {
    return (
      this.currentUser?.signInDetails?.loginId?.split("@")[0] || this.currentUser?.username?.split("@")[0] || "User"
    )
  }

  getUserEmail() {
    return this.currentUser?.signInDetails?.loginId || this.currentUser?.username || ""
  }

  async getJwtToken() {
    try {
      const session = await fetchAuthSession()
      return session.tokens?.accessToken?.toString() || null
    } catch (error) {
      console.error("Get JWT token error:", error)
      return null
    }
  }

  async getUserAttributes() {
    try {
      const session = await fetchAuthSession()
      return session.tokens?.accessToken?.payload || {}
    } catch (error) {
      console.error("Get user attributes error:", error)
      return {}
    }
  }
}

export default new AuthService()
