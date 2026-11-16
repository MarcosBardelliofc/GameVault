import React, { useMemo, useRef, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';
import { colors, spacing } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';

const passwordRequirements = [
  { label: 'Mínimo de 8 caracteres', test: (value: string) => value.length >= 8 },
  { label: 'Uma letra maiúscula', test: (value: string) => /[A-Z]/.test(value) },
  { label: 'Uma letra minúscula', test: (value: string) => /[a-z]/.test(value) },
  { label: 'Um número', test: (value: string) => /\d/.test(value) },
  { label: 'Um símbolo especial', test: (value: string) => /[^A-Za-z\d]/.test(value) },
];

const emailIsValid = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const [register, setRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const submittingRef = useRef(false);
  const requirements = useMemo(() => passwordRequirements.map(item => ({ ...item, met: item.test(password) })), [password]);
  const passwordComplete = requirements.every(item => item.met);
  const emailError = email.length > 0 && !emailIsValid(email) ? 'Informe um e-mail válido.' : undefined;
  const confirmError = confirm.length > 0 && confirm !== password ? 'As senhas não coincidem.' : undefined;

  const showError = (title: string, message: string) => Alert.alert(title, message);
  const submit = async () => {
    if (loading || submittingRef.current) return;
    setSubmitted(true);
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return showError('E-mail obrigatório', 'Informe seu e-mail para continuar.');
    if (!emailIsValid(normalizedEmail)) return showError('E-mail inválido', 'Informe um endereço de e-mail válido.');
    if (!password) return showError('Senha obrigatória', 'Informe sua senha para continuar.');
    if (register) {
      if (!username.trim()) return showError('Nome obrigatório', 'Informe um nome de usuário.');
      if (!passwordComplete) return showError('Senha inválida', 'Atenda a todos os requisitos de senha antes de criar a conta.');
      if (!confirm || confirm !== password) return showError('Confirmação inválida', 'A confirmação precisa ser igual à senha.');
    }

    submittingRef.current = true;
    setLoading(true);
    console.info('[GamerHub/Auth] form submitted', { mode: register ? 'signup' : 'signin', emailDomain: normalizedEmail.split('@')[1] || 'invalid' });
    try {
      const result = register ? await signUp(username.trim(), normalizedEmail, password) : await signIn(normalizedEmail, password);
      if (result.error) return showError(register ? 'Não foi possível criar a conta' : 'Não foi possível entrar', result.error.message);
      if (register && result.registered && !result.profile) {
        Alert.alert('Cadastro realizado', 'Conta criada com sucesso! Agora faça login.');
        setRegister(false);
        setUsername('');
        setEmail('');
        setPassword('');
        setConfirm('');
        setSubmitted(false);
      }
    } catch (error) {
      console.error('[GamerHub/Auth] form submission failed', error instanceof Error ? error.message : 'unknown error');
      showError('Erro inesperado', 'Não foi possível concluir a operação. Tente novamente.');
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const toggleMode = () => {
    if (loading) return;
    setRegister(current => !current);
    setSubmitted(false);
    setShowPassword(false);
    setShowConfirm(false);
    setPassword('');
    setConfirm('');
  };

  return <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.logo}><Image source={require('../../assets/gamevault-logo.png')} style={{ width: 120, height: 136, borderRadius: 24 }} resizeMode="contain" /><Text style={styles.title}>GameVault</Text><Text style={styles.subtitle}>Sua jornada gamer, organizada.</Text></View>
      <Field label="Nome de usuário" value={username} onChangeText={setUsername} hidden={!register} autoCapitalize="words" />
      <Field label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" error={submitted && !email ? 'E-mail obrigatório.' : emailError} />
      <Field label="Senha" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} revealable visible={showPassword} onToggleVisibility={() => setShowPassword(current => !current)} />
      {register && <PasswordRequirements requirements={requirements} />}
      {register && <Field label="Confirmar senha" value={confirm} onChangeText={setConfirm} secureTextEntry={!showConfirm} revealable visible={showConfirm} onToggleVisibility={() => setShowConfirm(current => !current)} error={submitted && !confirm ? 'Confirme sua senha.' : confirmError} />}
      <Button title={register ? 'Criar conta' : 'Entrar'} onPress={submit} loading={loading} />
      <Button title={register ? 'Já tenho uma conta' : 'Criar uma conta'} onPress={toggleMode} secondary loading={loading} />
    </ScrollView>
  </KeyboardAvoidingView>;
}

function PasswordRequirements({ requirements }: { requirements: { label: string; met: boolean }[] }) {
  return <View style={styles.requirements}>{requirements.map(item => <Text key={item.label} style={[styles.requirement, item.met ? styles.met : styles.unmet]}>{item.met ? '✓' : '○'} {item.label}</Text>)}</View>;
}

type FieldProps = React.ComponentProps<typeof TextInput> & { label: string; error?: string; hidden?: boolean; revealable?: boolean; visible?: boolean; onToggleVisibility?: () => void };
function Field({ label, error, hidden, revealable, visible, onToggleVisibility, ...props }: FieldProps) {
  if (hidden) return null;
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><View style={styles.inputRow}><TextInput {...props} placeholderTextColor={colors.muted} style={[styles.input, error && styles.inputError]} autoCapitalize={props.autoCapitalize || 'none'} />{revealable && <Pressable style={styles.eye} onPress={onToggleVisibility}><Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={21} color={colors.muted} /></Pressable>}</View>{error && <Text style={styles.error}>{error}</Text>}</View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, scroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg }, logo: { alignItems: 'center', marginBottom: spacing.lg }, mark: { color: colors.white, fontSize: 34, fontWeight: '900', backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 }, title: { color: colors.text, fontSize: 32, fontWeight: '900', marginTop: 14 }, subtitle: { color: colors.muted, marginTop: 6 }, field: { marginBottom: spacing.sm }, label: { color: colors.muted, marginBottom: 7, fontSize: 13 }, inputRow: { position: 'relative', justifyContent: 'center' }, input: { backgroundColor: colors.surface, color: colors.text, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 14, paddingRight: 48, fontSize: 16 }, inputError: { borderColor: colors.danger }, eye: { position: 'absolute', right: 14, padding: 4 }, error: { color: colors.danger, fontSize: 12, marginTop: 5 }, requirements: { backgroundColor: colors.surface, borderRadius: 12, padding: 12, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border }, requirement: { fontSize: 13, marginVertical: 3, fontWeight: '600' }, met: { color: colors.success }, unmet: { color: colors.danger },
});
