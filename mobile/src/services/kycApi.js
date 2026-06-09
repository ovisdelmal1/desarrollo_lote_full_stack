    import { apiRequest } from './api';

    export async function sendKyc({
    first_name,
    last_name,
    legal_address,
    country,
    dni_front,
    dni_back,
    }) {
    const formData = new FormData();

    formData.append('first_name', first_name);
    formData.append('last_name', last_name);
    formData.append('legal_address', legal_address);

    if (country) {
        formData.append('country', country);
    }

    formData.append('dni_front', {
        uri: dni_front,
        name: 'dni_front.jpg',
        type: 'image/jpeg',
    });

    formData.append('dni_back', {
        uri: dni_back,
        name: 'dni_back.jpg',
        type: 'image/jpeg',
    });

    return apiRequest('/users/me/kyc', {
        method: 'POST',
        auth: true,
        isFormData: true,
        body: formData,
    });
    }