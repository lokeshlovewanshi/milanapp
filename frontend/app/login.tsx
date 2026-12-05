import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from "react-native";
import FormField from "../components/FormField";
import AuthHero from "../components/AuthHero";
import { PrimaryButton, HelpVideosButton } from "../components/AuthButtons";
import OtpInput from "../components/OtpInput";
import { auth as authTheme } from "../components/theme";

import { useState, useEffect } from "react";
import { useLocalSearchParams } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { authAPI, profileAPI, otpAPI } from "../utils/api";
import Ionicons from '@expo/vector-icons/Ionicons';
import { useGuardedRouter } from "../utils/useGuardedRouter";
import { persistSession, destinationFor } from "../utils/afterAuth";
import { useLanguage } from "../localization/LanguageContext";

export default function LoginScreen() {
  const router = useGuardedRouter();
  const { t } = useLanguage();
  const params = useLocalSearchParams<{ email?: string; mode?: 'login' | 'signup' }>();
  const [mode, setMode] = useState<'login' | 'signup'>(params.mode === 'signup' ? 'signup' : 'login');
  const [email, setEmail] = useState(params.email ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!email) {
      AsyncStorage.getItem("user_email")
        .then((saved) => {
          if (saved) setEmail(saved);
        })
        .catch(() => {});
    }
  }, []);

  const handleLogin = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      Alert.alert("Error", "Please enter your email and password");
      return;
    }

    setLoading(true);
    try {
      const response = await authAPI.login({ email: trimmedEmail, password });

      await persistSession(response.data);
      await AsyncStorage.setItem("user_email", trimmedEmail);

      let needsEmailVerification = false;
      try {
        const me = await profileAPI.getMe();
        needsEmailVerification = me.data?.emailVerified === false;
      } catch {
        needsEmailVerification = true;
      }
      router.replace(needsEmailVerification ? "/verify-email" : destinationFor(response.data));
    } catch (error: any) {
      console.error("Login Error:", error);

      if (error.response?.status === 410) {
        Alert.alert(
          "Account unavailable",
          "This account was deleted or blocked. Restore it for admin review?",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Restore my account", onPress: () => restoreAccount() },
          ]
        );
        return;
      }

      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.detail ||
        error.message ||
        "Invalid email or password. Please try again.";
      Alert.alert("Login Failed", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const restoreAccount = async () => {
    setLoading(true);
    try {
      const response = await authAPI.restore({ email, password });
      await persistSession(response.data);
      await AsyncStorage.setItem("user_email", email);
      router.replace(destinationFor(response.data));
    } catch (error: any) {
      Alert.alert(
        "Could not restore account",
        error.response?.data?.message || error.response?.data?.detail || "Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      await otpAPI.request(trimmedEmail, 'SIGNUP');
      setOtpSent(true);
    } catch (error: any) {
      console.error('Caught error in handleRegister:', error);
      if (error.response?.status === 409) {
        Alert.alert(
          'Account Exists',
          'An account with this email already exists. Please login instead.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Login',
              onPress: () => setMode('login'),
            },
          ]
        );
      } else {
        const errMsg = error.response?.data?.detail || error.message || 'Please try again';
        Alert.alert('Registration Failed', errMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  const verifySignup = async (code: string) => {
    if (code.length !== 4 || loading) return;
    setLoading(true);
    try {
      const response = await authAPI.registerAfterOtp({
        email: email.trim(),
        password,
        code,
      });
      await persistSession(response.data);
      router.replace(destinationFor(response.data));
    } catch (error: any) {
      Alert.alert(
        'Verification Failed',
        error.response?.data?.detail || error.response?.data?.message || 'That code is not correct. Please try again.'
      );
      setOtpCode('');
    } finally {
      setLoading(false);
    }
  };

  const resendSignupOtp = async () => {
    setLoading(true);
    try {
      await otpAPI.request(email.trim(), 'SIGNUP');
      Alert.alert('Code Sent', `A new code was sent to ${email.trim()}.`);
    } catch (error: any) {
      Alert.alert('Could Not Send Code', error.response?.data?.detail || 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (otpSent) {
    return (
      <AuthHero
        title={t('auth.verifyEmail')}
        subtitle={`${t('auth.verifyEmailSubtitle')} ${email.trim()}`}
        onBack={() => {
          setOtpSent(false);
          setOtpCode('');
        }}
      >
        <Text style={styles.otpLabel}>{t('auth.verificationCode')}</Text>
        <OtpInput length={4} value={otpCode} onChange={setOtpCode} onComplete={verifySignup} />

        <TouchableOpacity disabled={loading} onPress={resendSignupOtp} style={styles.resend}>
          <Text style={styles.resendText}>{t('auth.resendCode')}</Text>
        </TouchableOpacity>

        <PrimaryButton
          label={loading ? t('auth.verifying') : t('auth.verifyAndCreate')}
          icon="checkmark-outline"
          loading={loading}
          onPress={() => verifySignup(otpCode)}
        />
      </AuthHero>
    );
  }

  return (
    <AuthHero
      title={mode === 'login' ? t('auth.welcomeBack') : t('auth.createAccount')}
      titleAccessory={<Ionicons name="heart" size={22} color="#B3122E" />}
      subtitle={mode === 'login' ? t('auth.signInSubtitle') : t('auth.createSubtitle')}
      onBack={() => router.back()}
    >
      {/* Segmented Mode Selector: Login | Sign Up */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          testID="auth-mode-login-btn"
          style={[styles.tabBtn, mode === 'login' && styles.tabBtnActive]}
          onPress={() => setMode('login')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>
            {t('auth.login')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          testID="auth-mode-signup-btn"
          style={[styles.tabBtn, mode === 'signup' && styles.tabBtnActive]}
          onPress={() => setMode('signup')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, mode === 'signup' && styles.tabTextActive]}>
            {t('auth.signUp')}
          </Text>
        </TouchableOpacity>
      </View>

      {mode === 'login' ? (
        <>
          <FormField
            testID="login-email-input"
            label={t('auth.email')}
            icon="mail-outline"
            placeholder={t('auth.emailPlaceholder')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
          />

          <FormField
            testID="login-password-input"
            label={t('auth.password')}
            icon="lock-closed-outline"
            placeholder={t('auth.passwordPlaceholder')}
            value={password}
            onChangeText={setPassword}
            secure
            autoComplete="password"
            textContentType="password"
            returnKeyType="done"
            onSubmitEditing={handleLogin}
          />

          <TouchableOpacity
            testID="login-forgot-btn"
            style={styles.forgotWrap}
            activeOpacity={0.7}
            onPress={() =>
              router.push(
                email.trim()
                  ? `/forgot-password?email=${encodeURIComponent(email.trim())}`
                  : "/forgot-password"
              )
            }
          >
            <Text style={styles.forgot}>{t('auth.forgotPassword')}</Text>
          </TouchableOpacity>

          <PrimaryButton
            testID="login-submit-btn"
            label={loading ? t('auth.loggingIn') : t('auth.login')}
            icon="lock-open-outline"
            loading={loading}
            onPress={handleLogin}
          />

          <View style={styles.footer}>
            <Text style={styles.footerText}>{t('auth.dontHaveAccount')} </Text>
            <TouchableOpacity
              testID="login-switch-signup-link"
              onPress={() => setMode('signup')}
              activeOpacity={0.7}
            >
              <Text style={styles.footerLink}>{t('auth.signUp')}</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <>
          <FormField
            testID="register-email-input"
            label={t('auth.email')}
            icon="mail-outline"
            placeholder={t('auth.emailPlaceholder')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
          />

          <FormField
            testID="register-password-input"
            label={t('auth.password')}
            icon="lock-closed-outline"
            placeholder={t('auth.passwordPlaceholder')}
            value={password}
            onChangeText={setPassword}
            secure
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
          />

          <FormField
            testID="register-confirm-password-input"
            label={t('auth.confirmPassword')}
            icon="shield-checkmark-outline"
            placeholder={t('auth.confirmPasswordPlaceholder')}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secure
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={handleRegister}
          />

          <PrimaryButton
            testID="register-submit-btn"
            label={loading ? t('auth.sendingCode') : t('auth.signUp')}
            icon="person-add-outline"
            loading={loading}
            onPress={handleRegister}
          />

          <View style={styles.footer}>
            <Text style={styles.footerText}>{t('auth.alreadyHaveAccount')} </Text>
            <TouchableOpacity
              testID="signup-switch-login-link"
              onPress={() => setMode('login')}
              activeOpacity={0.7}
            >
              <Text style={styles.footerLink}>{t('auth.login')}</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      <View style={styles.helpVideosWrap}>
        <HelpVideosButton
          testID="login-help-videos-btn"
          label={t('auth.helpVideos')}
          onPress={() => router.push('/help-videos')}
        />
      </View>
    </AuthHero>
  );
}

const styles = StyleSheet.create({
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#F5EDED",
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#EBD8DA",
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
  },
  tabBtnActive: {
    backgroundColor: authTheme.maroon,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#777777",
  },
  tabTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  forgotWrap: {
    alignSelf: "flex-end",
    marginTop: -4,
    marginBottom: 16,
  },
  forgot: {
    color: authTheme.link,
    fontSize: 13,
    fontWeight: "600",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
  },
  footerText: {
    color: "#666666",
    fontSize: 14,
  },
  footerLink: {
    color: authTheme.crimson,
    fontSize: 14,
    fontWeight: "700",
  },
  otpLabel: {
    fontSize: 14,
    color: '#666666',
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  resend: {
    alignItems: 'center',
    marginVertical: 14,
  },
  resendText: {
    fontSize: 14,
    color: authTheme.link,
    fontWeight: '700',
  },
  helpVideosWrap: {
    marginTop: 16,
  },
});
