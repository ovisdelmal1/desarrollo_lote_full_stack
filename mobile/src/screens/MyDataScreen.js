    import { useEffect, useState } from 'react';
    import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TextInput } from 'react-native';
    import { ScreenHeader } from '../components/ScreenHeader';
    import { ScreenLayout } from '../components/ScreenLayout';
    import { Surface } from '../components/m3/Surface';
    import { Button } from '../components/Button';
    import { colors, spacing, typography } from '../theme';
    import { apiRequest } from '../services/api';
    import { useDialog } from '../context/DialogContext';

    export function MyDataScreen({ navigation }) {
    const { showDialog } = useDialog();
    const [loading, setLoading] = useState(true);
    const [saveLoading, setSaveLoading] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    // Estados para controlar los campos del formulario
    const [form, setForm] = useState({
        email: '',
        first_name: '',
        last_name: '',
        legal_address: '',
        country: 'Argentina',
        kyc_status: '',
    });

    async function loadProfileData() {
        try {
        setLoading(true);
        const response = await apiRequest('/users/me', { auth: true });
        const data = response?.user || response;
        setForm({
            email: data.email || '',
            first_name: data.first_name || '',
            last_name: data.last_name || '',
            legal_address: data.legal_address || '',
            country: data.country || 'Argentina',
            kyc_status: data.kyc_status || '',
        });
        } catch (error) {
        showDialog({
            title: 'Error',
            message: error?.message || 'No se pudieron obtener tus datos personales.',
            variant: 'error',
        });
        navigation.goBack();
        } finally {
        setLoading(false);
        }
    }

    useEffect(() => {
        loadProfileData();
    }, []);

    const handleUpdateField = (field, value) => {
        setForm(prev => ({ ...prev, [field]: value }));
    };

    async function handleSaveChanges() {
        try {
        setSaveLoading(true);
        
        const payload = {
            first_name: form.first_name,
            last_name: form.last_name,
            legal_address: form.legal_address,
            country: form.country,
        };

        await apiRequest('/users/me', {
            method: 'PUT',
            body: payload,
            auth: true,
        });

        showDialog({
            title: 'Éxito',
            message: 'Tus datos fueron actualizados correctamente.',
            variant: 'success',
        });
        
        setIsEditing(false);
        } catch (error) {
        if (error.errors && error.errors.length > 0) {
            const errorMessages = error.errors.map(err => err.msg).join('\n');
            showDialog({ title: 'Datos inválidos', message: errorMessages, variant: 'error' });
        } else {
            showDialog({ title: 'Error al guardar', message: error.message || 'No se pudieron guardar los cambios.', variant: 'error' });
        }
        } finally {
        setSaveLoading(false);
        }
    }

    if (loading) {
        return (
        <ScreenLayout shape="lavender" safe>
            <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.brown} />
            </View>
        </ScreenLayout>
        );
    }

    const getKycStatusLabel = (status) => {
        switch (status) {
        case 'submitted': return 'En revisión (24hs)';
        case 'approved': return 'Verificado';
        case 'rejected': return 'Rechazado';
        default: return 'No iniciado';
        }
    };

    return (
        <ScreenLayout shape="lavender" safe>
        <ScreenHeader
            title="Mis Datos"
            subtitle={isEditing ? "Modificá tus datos en los campos de abajo" : "Información de perfil y verificación de identidad"}
            shape="brown"
            onBack={() => {
            if (isEditing) {
                setIsEditing(false);
                loadProfileData(); // Revierte cambios si cancela
            } else {
                navigation.goBack();
            }
            }}
            embedded
        />
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
            <Surface style={styles.card}>
            
            <Text style={styles.sectionTitle}>Información de la Cuenta</Text>
            <View style={styles.dataGroup}>
                <Text style={styles.label}>Correo Electrónico (No modificable)</Text>
                <Text style={styles.disabledValue}>{form.email}</Text>
            </View>

            <View style={styles.separator} />

            <Text style={styles.sectionTitle}>Datos Personales</Text>

            {/* CAMPO: NOMBRE */}
            <View style={styles.dataGroup}>
                <Text style={styles.label}>Nombre</Text>
                {isEditing ? (
                <TextInput
                    style={styles.input}
                    value={form.first_name}
                    onChangeText={(txt) => handleUpdateField('first_name', txt)}
                    placeholder="Ingresá tu nombre"
                />
                ) : (
                <Text style={styles.value}>{form.first_name || '—'}</Text>
                )}
            </View>

            {/* CAMPO: APELLIDO */}
            <View style={styles.dataGroup}>
                <Text style={styles.label}>Apellido</Text>
                {isEditing ? (
                <TextInput
                    style={styles.input}
                    value={form.last_name}
                    onChangeText={(txt) => handleUpdateField('last_name', txt)}
                    placeholder="Ingresá tu apellido"
                />
                ) : (
                <Text style={styles.value}>{form.last_name || '—'}</Text>
                )}
            </View>

            {/* CAMPO: DIRECCIÓN */}
            <View style={styles.dataGroup}>
                <Text style={styles.label}>Dirección Legal</Text>
                {isEditing ? (
                <TextInput
                    style={styles.input}
                    value={form.legal_address}
                    onChangeText={(txt) => handleUpdateField('legal_address', txt)}
                    placeholder="Ej. Av. Siempreviva 742"
                />
                ) : (
                <Text style={styles.value}>{form.legal_address || 'No especificada'}</Text>
                )}
            </View>

            {/* CAMPO: PAÍS */}
            <View style={styles.dataGroup}>
                <Text style={styles.label}>País de Residencia</Text>
                {isEditing ? (
                <TextInput
                    style={styles.input}
                    value={form.country}
                    onChangeText={(txt) => handleUpdateField('country', txt)}
                    placeholder="Argentina"
                />
                ) : (
                <Text style={styles.value}>{form.country}</Text>
                )}
            </View>

            {/* ESTADO KYC (SIEMPRE DE LECTURA) */}
            {!isEditing && (
                <View style={styles.dataGroup}>
                <Text style={styles.label}>Estado de Verificación</Text>
                <View style={[
                    styles.badge, 
                    form.kyc_status === 'approved' ? styles.badgeApproved : styles.badgePending
                ]}>
                    <Text style={styles.badgeText}>
                    {getKycStatusLabel(form.kyc_status)}
                    </Text>
                </View>
                </View>
            )}

            {/* BOTONES DE ACCIÓN FLUIDOS */}
            {isEditing ? (
                <View style={styles.buttonRow}>
                <Button 
                    title="Cancelar" 
                    variant="outline" 
                    onPress={() => { setIsEditing(false); loadProfileData(); }}
                    style={{ flex: 1, marginRight: spacing.sm }}
                />
                <Button 
                    title="Guardar" 
                    onPress={handleSaveChanges} 
                    loading={saveLoading}
                    style={{ flex: 1 }}
                />
                </View>
            ) : (
                <Button 
                title="Editar Datos" 
                onPress={() => setIsEditing(true)} 
                style={styles.editButton}
                />
            )}

            </Surface>
        </ScrollView>
        </ScreenLayout>
    );
    }

    const styles = StyleSheet.create({
    container: { padding: spacing.lg },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: spacing.lg,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    sectionTitle: {
        fontSize: 16,
        color: colors.brown || '#5A4A42',
        fontFamily: typography.bodyBold.fontFamily,
        fontWeight: '700',
        marginBottom: spacing.md,
        marginTop: spacing.xs,
    },
    dataGroup: { marginBottom: spacing.md },
    label: { fontSize: 13, color: '#718096', fontWeight: '500', marginBottom: 4 },
    value: { fontSize: 16, color: '#2D3748', fontWeight: '600', paddingVertical: 4 },
    disabledValue: { fontSize: 16, color: '#A0AEC0', fontWeight: '600', paddingVertical: 4 },
    input: {
        backgroundColor: '#F7FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 12,
        paddingHorizontal: spacing.md,
        height: 48,
        fontSize: 15,
        color: '#2D3748',
    },
    separator: { height: 1, backgroundColor: '#E2E8F0', marginVertical: spacing.sm },
    badge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, marginTop: 4 },
    badgePending: { backgroundColor: '#FEFCBF' },
    badgeApproved: { backgroundColor: '#C6F6D5' },
    badgeText: { fontSize: 14, fontWeight: '600', color: '#744210' },
    buttonRow: { flexDirection: 'row', marginTop: spacing.lg },
    editButton: { marginTop: spacing.lg, borderRadius: 14 }
    });