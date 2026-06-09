import { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, Modal, FlatList } from 'react-native';
import { ScreenHeader } from '../../components/ScreenHeader';
import { ScreenLayout } from '../../components/ScreenLayout';
import { Button } from '../../components/Button';
import { colors, spacing, typography } from '../../theme';
import { addPaymentMethod } from '../../services/loteApi'; // <- Corregido aquí
import { useDialog } from '../../context/DialogContext';

export function AddPaymentScreen({ navigation }) {
  const { showDialog } = useDialog();
  const [loading, setLoading] = useState(false);

  // Estado del Formulario
  const [form, setForm] = useState({
    type: 'credit_card', 
    card_type: 'Crédito', 
    currency: 'ARS',
    card_brand: 'Visa',
    card_last4: '',
    card_exp_month: '',
    card_exp_year: '',
    bank_name: '',
    account_number: '',
  });

  // Estados para controlar los Modales desplegables
  const [activeModal, setActiveModal] = useState(null); 

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  async function handleSave() {
    try {
      setLoading(true);
      
      const isTarjeta = form.type === 'credit_card';

      const payload = {
        type: form.type,
        currency: form.currency,
        ...(isTarjeta ? {
          card_brand: `${form.card_brand} (${form.card_type})`, 
          card_last4: form.card_last4,
          card_exp_month: parseInt(form.card_exp_month, 10) || null,
          card_exp_year: parseInt(form.card_exp_year, 10) || null,
        } : {
          // Nos aseguramos de tomar los campos limpios del estado
          bank_name: form.bank_name || 'Banco',
          account_number: form.account_number,
        })
      };

      // Controlamos en el front antes de mandar si falta el número de cuenta
      if (!isTarjeta && !payload.account_number) {
        showDialog({ title: 'Datos faltantes', message: 'Por favor, ingresá el número de cuenta o CBU completo.', variant: 'error' });
        setLoading(false);
        return;
      }

      await addPaymentMethod(payload); 

      showDialog({
        title: 'Éxito',
        message: 'Medio de pago agregado correctamente',
        variant: 'success',
      });
      navigation.goBack();
    } catch (error) {
      if (error.errors && error.errors.length > 0) {
        const errorMessages = error.errors.map(err => err.msg).join('\n');
        showDialog({ title: 'Datos inválidos', message: errorMessages, variant: 'error' });
      } else {
        showDialog({ title: 'Error al guardar', message: error.message || 'Ocurrió un error inesperado', variant: 'error' });
      }
    } finally {
      setLoading(false);
    }
  }

  const types = [{ label: 'Tarjeta', value: 'credit_card' }, { label: 'Cuenta Bancaria', value: 'bank_account' }];
  const cardTypes = [{ label: 'Crédito', value: 'Crédito' }, { label: 'Débito', value: 'Débito' }];
  const currencies = [{ label: 'ARS (Peso Argentino)', value: 'ARS' }, { label: 'USD (Dólar Estadounidense)', value: 'USD' }];
  const brands = [{ label: 'Visa', value: 'Visa' }, { label: 'Mastercard', value: 'Mastercard' }, { label: 'American Express', value: 'American Express' }];
  
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 12 }, (_, i) => String(currentYear + i));
  const months = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));

  const CustomDropdown = ({ label, value, onPress }) => (
    <View style={styles.fieldContainer}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity style={styles.dropdownSelector} onPress={onPress} activeOpacity={0.7}>
        <Text style={styles.dropdownSelectorText}>{value}</Text>
        <Text style={styles.arrowIcon}>▼</Text>
      </TouchableOpacity>
    </View>
  );

  const RenderModal = ({ visible, title, data, onSelect }) => (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setActiveModal(null)}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setActiveModal(null)}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{title}</Text>
          <FlatList
            data={data}
            keyExtractor={(item, index) => index.toString()}
            renderItem={({ item }) => (
              <TouchableOpacity 
                style={styles.modalOption} 
                onPress={() => { onSelect(item.value || item); setActiveModal(null); }}
              >
                <Text style={styles.modalOptionText}>{item.label || item}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </TouchableOpacity>
    </Modal>
  );

  return (
    <ScreenLayout shape="lavender" safe>
      <ScreenHeader
        title="Medios de Pago"
        subtitle="Completa la información a continuación para vincular tu tarjeta o cuenta bancaria de forma segura."
        shape="brown"
        onBack={() => navigation.goBack()}
        embedded
      />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.cardContainer}>
          
          <CustomDropdown 
            label="Tipo de Pago" 
            value={form.type === 'credit_card' ? 'Tarjeta' : 'Cuenta Bancaria'} 
            onPress={() => setActiveModal('type')} 
          />

          <CustomDropdown 
            label="Moneda" 
            value={currencies.find(c => c.value === form.currency)?.label} 
            onPress={() => setActiveModal('currency')} 
          />

          {form.type === 'credit_card' && (
            <View>
              <CustomDropdown 
                label="Tipo de Tarjeta" 
                value={form.card_type} 
                onPress={() => setActiveModal('card_type')} 
              />

              <CustomDropdown 
                label="Marca de Tarjeta" 
                value={form.card_brand} 
                onPress={() => setActiveModal('card_brand')} 
              />

              <View style={styles.fieldContainer}>
                <Text style={styles.label}>Últimos 4 dígitos</Text>
                <TextInput
                  style={styles.input}
                  placeholder="••••"
                  placeholderTextColor="#A0AEC0"
                  keyboardType="numeric"
                  maxLength={4}
                  value={form.card_last4}
                  onChangeText={(txt) => updateField('card_last4', txt)}
                />
              </View>

              <Text style={styles.label}>Fecha de Vencimiento</Text>
              <View style={styles.row}>
                <TouchableOpacity style={[styles.dropdownSelector, { flex: 1, marginRight: spacing.sm }]} onPress={() => setActiveModal('month')}>
                  <Text style={styles.dropdownSelectorText}>{form.card_exp_month || 'Mes'}</Text>
                  <Text style={styles.arrowIcon}>▼</Text>
                </TouchableOpacity>
                
                <TouchableOpacity style={[styles.dropdownSelector, { flex: 1 }]} onPress={() => setActiveModal('year')}>
                  <Text style={styles.dropdownSelectorText}>{form.card_exp_year || 'Año'}</Text>
                  <Text style={styles.arrowIcon}>▼</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {form.type === 'bank_account' && (
            <View>
              <View style={styles.fieldContainer}>
                <Text style={styles.label}>Nombre del Banco</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej. Banco Galicia"
                  placeholderTextColor="#A0AEC0"
                  value={form.bank_name}
                  onChangeText={(txt) => updateField('bank_name', txt)}
                />
              </View>

              <View style={styles.fieldContainer}>
                <Text style={styles.label}>Número de Cuenta / CBU</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ingresá los 22 dígitos de tu CBU"
                  placeholderTextColor="#A0AEC0"
                  keyboardType="numeric"
                  value={form.account_number}
                  onChangeText={(txt) => updateField('account_number', txt)}
                />
              </View>
            </View>
          )}

          <Button 
            title="Guardar Medio de Pago" 
            onPress={handleSave} 
            loading={loading}
            style={styles.saveButton}
          />
        </View>
      </ScrollView>

      <RenderModal visible={activeModal === 'type'} title="Seleccioná Tipo de Pago" data={types} onSelect={(val) => updateField('type', val)} />
      <RenderModal visible={activeModal === 'card_type'} title="Seleccioná Tipo de Tarjeta" data={cardTypes} onSelect={(val) => updateField('card_type', val)} />
      <RenderModal visible={activeModal === 'currency'} title="Seleccioná Moneda" data={currencies} onSelect={(val) => updateField('currency', val)} />
      <RenderModal visible={activeModal === 'card_brand'} title="Seleccioná Marca" data={brands} onSelect={(val) => updateField('card_brand', val)} />
      <RenderModal visible={activeModal === 'month'} title="Seleccioná Mes de Vencimiento" data={months} onSelect={(val) => updateField('card_exp_month', val)} />
      <RenderModal visible={activeModal === 'year'} title="Seleccioná Año de Vencimiento" data={years} onSelect={(val) => updateField('card_exp_year', val)} />

    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: spacing.lg,
    marginTop: spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  fieldContainer: {
    marginBottom: spacing.xs,
  },
  label: {
    fontSize: 14,
    color: '#4A5568',
    fontFamily: typography.bodyBold.fontFamily,
    fontWeight: '500',
    marginTop: spacing.sm,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#F7FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: spacing.md,
    fontSize: 15,
    color: '#2D3748',
    height: 52,
  },
  dropdownSelector: {
    backgroundColor: '#F7FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownSelectorText: {
    fontSize: 15,
    color: '#2D3748',
  },
  arrowIcon: {
    fontSize: 10,
    color: '#718096',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  saveButton: {
    marginTop: spacing.xl,
    borderRadius: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: spacing.lg,
    maxHeight: '60%',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2D3748',
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  modalOption: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF2F7',
  },
  modalOptionText: {
    fontSize: 16,
    color: '#4A5568',
    textAlign: 'center',
  },
});