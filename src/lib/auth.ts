import { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { UserRole, UserStatus } from "@prisma/client"
import { ActivityLogger } from "@/lib/activity-logger"
import { TURNSTILE_FAILED, verifyTurnstileToken } from "@/lib/turnstile"
import { ACCOUNT_INACTIVE } from "@/lib/auth-errors"
import { getActiveTurnstile } from "@/lib/app-settings"

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        turnstileToken: { label: "Turnstile", type: "text" }
      },
      async authorize(credentials, req) {
        // Outside the try below so the form can tell a failed check from a wrong password
        const remoteIp = req?.headers?.["cf-connecting-ip"] as string | undefined
        const turnstile = await getActiveTurnstile()
        if (turnstile && !(await verifyTurnstileToken(turnstile.secretKey, credentials?.turnstileToken, remoteIp))) {
          throw new Error(TURNSTILE_FAILED)
        }

        if (!credentials?.email || !credentials?.password) {
          return null
        }

        let user
        try {
          user = await prisma.user.findUnique({
            where: {
              email: credentials.email.trim().toLowerCase()
            }
          })

          if (!user || !user.passwordHash) {
            return null
          }

          const isPasswordValid = await bcrypt.compare(
            credentials.password,
            user.passwordHash
          )

          if (!isPasswordValid) {
            return null
          }
        } catch (error) {
          console.error('Auth error:', error)
          return null
        }

        // Checked only after the password, so it doesn't reveal which emails have accounts
        if (user.status !== UserStatus.ACTIVE) {
          throw new Error(ACCOUNT_INACTIVE)
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        }
      }
    })
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role
        token.name = user.name
        token.email = user.email
        return token
      }

      // The JWT lives for 30 days, so re-read the account on every session check:
      // a role change, suspension or deletion then takes effect on the next request.
      // Throwing here makes NextAuth return no session and clear the cookie.
      let current
      try {
        current = await prisma.user.findUnique({
          where: { id: token.sub! },
          select: { role: true, status: true, name: true, email: true },
        })
      } catch (error) {
        // A database hiccup shouldn't sign everyone out; API routes fail on their own anyway
        console.error('Session refresh failed:', error)
        return token
      }

      if (!current || current.status !== UserStatus.ACTIVE) {
        throw new Error('Session revoked: account removed or not active')
      }

      token.role = current.role
      token.name = current.name
      // Profile edits are saved first, so update() from the client needs nothing extra here
      token.email = current.email

      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.sub!
        session.user.role = token.role as UserRole
        session.user.name = token.name
        session.user.email = token.email ?? session.user.email
      }
      return session
    },
  },
  pages: {
    signIn: "/auth/signin",
    error: "/auth/signin",
  },
  events: {
    async signIn({ user }) {
      // Update last login timestamp
      try {
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() }
        })
        
        // Log activity
        await ActivityLogger.userLogin(user.id, user.email!)
      } catch (error) {
        console.error('Failed to update last login:', error)
      }
    },
  },
  logger: {
    error(code, metadata) {
      // Suppress CLIENT_FETCH_ERROR noise
      if (code !== 'CLIENT_FETCH_ERROR') {
        console.error('NextAuth Error:', code, metadata)
      }
    },
    warn(code) {
      console.warn('NextAuth Warning:', code)
    },
    debug(code, metadata) {
      // Only log in development and suppress CLIENT_FETCH_ERROR
      if (process.env.NODE_ENV === 'development' && code !== 'CLIENT_FETCH_ERROR') {
        console.debug('NextAuth Debug:', code, metadata)
      }
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: false,
  // Add additional configuration to reduce fetch errors
  useSecureCookies: process.env.NODE_ENV === 'production',
  cookies: {
    sessionToken: {
      name: process.env.NODE_ENV === 'production' ? '__Secure-next-auth.session-token' : 'next-auth.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },
}

export default authOptions
