import { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import { ScreenHeader } from '../../components/ScreenHeader';
import { ScreenLayout } from '../../components/ScreenLayout';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';

import { spacing } from '../../theme';

import { register } from '../../services/authApi';
import { ApiError } from '../../services/api';

import { useAuth } from '../../context/AuthContext';
import { useDialog } from '../../context/DialogContext';

export function RegisterScreen({ navigation }) {
  const { setUser } = useAuth();
  const { showDialog } = useDialog();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    const errors = {};

    if (!email.trim()) {
      errors.email = 'Email obligatorio';
    }

    if (!password) {
      errors.password = 'Contraseña obligatoria';
    }

    if (password !== confirmPassword) {
      errors.confirmPassword = 'Las contraseñas no coinciden';
    }

    if (Object.keys(errors).length) {
      showDialog({
        title: 'Error',
        message: Object.values(errors)[0],
        variant: 'error',
      });
      return;
    }

    try {
      setLoading(true);

      const data = await register(email, password);

      setUser(data.user);

      navigation.navigate('Kyc');
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.code === 'EMAIL_EXISTS'
      ) {
        showDialog({
          title: 'Error',
          message: 'Ya existe una cuenta con ese email',
          variant: 'error',
        });
      } else {
        showDialog({
          title: 'Error',
          message:
            error.message ||
            'No se pudo registrar la cuenta',
          variant: 'error',
        });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScreenLayout shape="lavender" safe>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScreenHeader
          title="Crear cuenta"
          subtitle="Paso 1 de 2"
          shape="brown"
          onBack={() => navigation.goBack()}
          embedded
        />

        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="tu@email.com"
          />

          <Input
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <Input
            label="Confirmar contraseña"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
          />

          <Button
            title="Crear cuenta"
            onPress={handleRegister}
            loading={loading}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
});