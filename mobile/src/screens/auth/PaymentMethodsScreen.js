import { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { ScreenHeader } from '../../components/ScreenHeader';
import { ScreenLayout } from '../../components/ScreenLayout';
import { Button } from '../../components/Button';
import { colors, spacing, typography } from '../../theme';
import { fetchPaymentMethods } from '../../services/loteApi';
import { ApiError } from '../../services/api';
import { useDialog } from '../../context/DialogContext';
import { useAuth } from '../../context/AuthContext';

export function PaymentMethodsScreen({ navigation }) {
  const { showDialog } = useDialog();
  const { registerDraft, setRegisterDraft, setUser } = useAuth();
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      setLoading(true);
      // fetchPaymentMethods ya normaliza el array internamente
      const response = await fetchPaymentMethods();
      setMethods(response || []);
    } catch (error) {
      showDialog({
        title: 'Error',
        message: error instanceof ApiError ? error.message : 'No se pudieron cargar los medios de pago',
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', load);
    return unsubscribe;
  }, [navigation]);

  function handleContinue() {
    if (registerDraft?.authResponse?.user) {
      setUser(registerDraft.authResponse.user);
      setRegisterDraft({});
      return;
    }
    navigation.goBack();
  }

  return (
    <ScreenLayout shape="lavender" safe>
      <ScreenHeader
        title="Medios de pago"
        subtitle="Administrá tus métodos"
        shape="brown"
        onBack={() => navigation.goBack()}
        embedded
      />
      <View style={styles.content}>
        <FlatList
          data={methods}
          keyExtractor={(item) => String(item.id)}
          ListEmptyComponent={<Text style={styles.empty}>Todavía no agregaste medios de pago</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              {/* Usa el label dinámico procesado o cae en el mapeo secundario por seguridad */}
              <Text style={styles.cardTitle}>{item.label || item.titular}</Text>
              <Text style={styles.cardMeta}>
                Moneda: {item.currency} | Tipo: {item.type === 'credit_card' ? 'Tarjeta' : 'Cuenta Bancaria'}
              </Text>
              {item.type === 'credit_card' && item.card_exp_month && (
                <Text style={styles.cardMeta}>Vence: {item.card_exp_month}/{item.card_exp_year}</Text>
              )}
            </View>
          )}
        />
        <Button title="Agregar medio de pago" onPress={() => navigation.navigate('AddPayment')} />
        <Button title="Continuar" variant="outline" onPress={handleContinue} disabled={loading} />
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, padding: spacing.lg, gap: spacing.sm },
  card: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { ...typography.bodyBold, color: colors.brown },
  cardMeta: { ...typography.captionMd, marginTop: 4, color: colors.textMuted || '#666' },
  empty: { ...typography.captionMd, textAlign: 'center', marginVertical: spacing.lg },
});