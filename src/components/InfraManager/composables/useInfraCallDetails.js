import { ref } from 'vue';
import { downloadBase64Document } from '@/utils/ido.js';
import { USE_MOCK_DATA } from '@/config/mockRuntime.js';

export const useInfraCallDetails = ({ axiosInstance, loadCallById }) => {
    const isDialogVisible = ref(false);
    const selectedCall = ref(null);
    const documents = ref([]);
    const negotiations = ref([]);
    const errorOccurred = ref(false);
    const timelineEvents = ref([]);
    const downloadingDocumentId = ref(null);

    const fetchUserFullName = async (userId) => {
        if (!userId || USE_MOCK_DATA) return '';
        try {
            const response = await axiosInstance.get(`/api/infra-manager/users/${userId}`);
            return response?.data?.fullName || '';
        } catch (error) {
            console.debug(`Не удалось загрузить пользователя ${userId}:`, error);
            return '';
        }
    };

    const fetchDocuments = async (callId) => {
        try {
            const response = await axiosInstance.get(`/api/infra-manager/calls/${callId}/documents`);
            documents.value = response.data;
        } catch (error) {
            console.error('Ошибка при загрузке документов:', error);
        }
    };

    const fetchNegotiations = async (callId) => {
        try {
            const response = await axiosInstance.get(`/api/infra-manager/calls/${callId}/negotiations`);
            negotiations.value = response.data;
        } catch (error) {
            console.error('Ошибка при загрузке данных о согласованиях:', error);
        }
    };

    const loadCall = async (callId) => {
        const callData = await loadCallById(callId);

        timelineEvents.value = [
            { date: callData.utcDateRegistered, label: 'Регистраиця' },
            { date: callData.utcDateOpened, label: 'Открытие' },
            { date: callData.utcDateAccomplished, label: 'Выполнение' },
            { date: callData.utcDateClosed, label: 'Закрытие' },
        ].filter(event => event.date);

        const [initiatorFullName, clientFullName, ownerFullName, executorFullName, accomplisherFullName] = await Promise.all([
            fetchUserFullName(callData.initiatorID),
            fetchUserFullName(callData.clientID),
            fetchUserFullName(callData.ownerID),
            fetchUserFullName(callData.executorID),
            fetchUserFullName(callData.accomplisherID),
        ]);

        selectedCall.value = {
            ...callData,
            initiatorFullName: initiatorFullName || callData.initiatorFullName || '',
            clientFullName: clientFullName || callData.clientFullName || '',
            ownerFullName: ownerFullName || callData.ownerFullName || '',
            executorFullName: executorFullName || callData.executorFullName || '',
            accomplisherFullName: accomplisherFullName || callData.accomplisherFullName || '',
        };
    };

    const openCallDetails = async (callId) => {
        isDialogVisible.value = true;
        errorOccurred.value = false;
        try {
            await loadCall(callId);
            await fetchNegotiations(callId);
            await fetchDocuments(callId);
        } catch (error) {
            console.debug('Ошибка при загрузке информации о заявке:', error);
            errorOccurred.value = true;
        }
    };

    const refreshCall = async () => {
        const callId = selectedCall.value?.id;
        if (!callId) return false;

        try {
            await loadCall(callId);
            return true;
        } catch (error) {
            console.debug('Ошибка при обновлении информации о заявке:', error);
            return false;
        }
    };

    const closeDialog = () => {
        isDialogVisible.value = false;
        selectedCall.value = null;
    };

    const downloadDocument = async (document) => {
        if (!document?.id || !document?.name) return;

        downloadingDocumentId.value = document.id;

        try {
            const response = await axiosInstance.get(`/api/infra-manager/documents/${document.id}`, {
                params: {
                    objectId: document.objectId || undefined,
                    fileName: document.name,
                },
            });

            downloadBase64Document(response.data, document.name);
        } catch (error) {
            console.error('Ошибка при скачивании документа:', error);
            window.dispatchEvent(new CustomEvent('toast', {
                detail: {
                    severity: 'error',
                    summary: 'Заявки',
                    detail: `Не удалось скачать файл ${document.name}`,
                },
            }));
        } finally {
            downloadingDocumentId.value = null;
        }
    };

    return {
        isDialogVisible,
        selectedCall,
        documents,
        negotiations,
        errorOccurred,
        timelineEvents,
        downloadingDocumentId,
        openCallDetails,
        refreshCall,
        closeDialog,
        downloadDocument,
        fetchUserFullName,
    };
};
