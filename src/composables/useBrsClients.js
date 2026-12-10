import { computed, reactive, ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import {
    getBrsClients,
    createBrsClient,
    updateBrsClient,
    deleteBrsClient,
} from '@/api/brs.js';
import { toClientModel } from '@/utils/brsTree.js';

export function useBrsClients() {
    const toast = useToast();
    const clients = ref([]);
    const loading = ref(false);
    const error = ref(false);
    const errorDetail = ref('');
    const saving = ref(false);
    const deleting = ref(false);
    const updatingIds = reactive(new Set());

    const clientDialog = reactive({
        visible: false,
        id: null,
        name: '',
        key: '',
        isActive: true,
    });

    const deleteDialog = reactive({
        visible: false,
        client: null,
    });

    const activeClientsCount = computed(() => clients.value.filter((client) => client.isActive).length);

    const loadClients = async () => {
        loading.value = true;
        error.value = false;
        errorDetail.value = '';

        try {
            const response = await getBrsClients({ page: 1, pageSize: 1000 });
            clients.value = (response.data?.clients || []).map((client) => toClientModel(client));
        } catch (requestError) {
            error.value = true;
            errorDetail.value = getApiErrorMessage(requestError);
            toast.add({
                severity: 'error',
                summary: 'Не удалось загрузить системы',
                detail: errorDetail.value,
                life: 4000,
            });
        } finally {
            loading.value = false;
        }
    };

    const openClientDialog = (client = null) => {
        clientDialog.visible = true;
        clientDialog.id = client?.id ?? null;
        clientDialog.name = client?.name ?? '';
        clientDialog.key = client?.key ?? '';
        clientDialog.isActive = client?.isActive ?? true;
    };

    const findClientByName = (name, ignoredId = null) => {
        const normalized = name.trim().toLocaleLowerCase('ru-RU');

        return clients.value.find((client) => (
            client.id !== ignoredId && client.name.trim().toLocaleLowerCase('ru-RU') === normalized
        )) || null;
    };

    const findClientByKey = (key, ignoredId = null) => (
        clients.value.find((client) => (
            client.id !== ignoredId && client.key.trim() === key.trim()
        )) || null
    );

    const validateClient = () => {
        const name = clientDialog.name.trim();
        const key = clientDialog.key.trim();

        if (!name) return { field: 'name', message: 'Название системы не может быть пустым.' };
        if (!key) return { field: 'key', message: 'Ключ доступа не может быть пустым.' };
        if (findClientByName(name, clientDialog.id)) {
            return { field: 'name', message: 'Система с таким названием уже существует.' };
        }
        if (findClientByKey(key, clientDialog.id)) {
            return { field: 'key', message: 'Система с таким ключом доступа уже существует.' };
        }

        return null;
    };

    const submitClient = async (payload = null) => {
        if (payload) Object.assign(clientDialog, payload);

        const editing = Boolean(clientDialog.id);

        if (editing && !canUpdate.value) return;
        if (!editing && !canCreate.value) return;

        const validation = validateClient();
        if (validation) return validation;

        saving.value = true;

        try {
            if (editing) {
                const response = await updateBrsClient(clientDialog.id, {
                    id: clientDialog.id,
                    name: clientDialog.name.trim(),
                    key: clientDialog.key.trim(),
                    isActive: clientDialog.isActive,
                });
                const updated = toClientModel(response.data);
                const index = clients.value.findIndex((client) => client.id === updated.id);

                if (index >= 0) clients.value[index] = updated;
            } else {
                const response = await createBrsClient({
                    name: clientDialog.name.trim(),
                    key: clientDialog.key.trim(),
                    isActive: clientDialog.isActive,
                });
                clients.value.push(toClientModel(response.data));
            }

            clientDialog.visible = false;
            toast.add({
                severity: 'success',
                summary: editing ? 'Система сохранена' : 'Система добавлена',
                life: 3000,
            });
            return null;
        } catch (requestError) {
            toast.add({
                severity: 'error',
                summary: 'Не удалось сохранить систему',
                detail: getApiErrorMessage(requestError),
                life: 4000,
            });
            return null;
        } finally {
            saving.value = false;
        }
    };

    const toggleClientActive = async (client, value) => {
        if (!canUpdate.value || updatingIds.has(client.id)) return;

        const previous = client.isActive;
        client.isActive = value;
        updatingIds.add(client.id);

        try {
            const response = await updateBrsClient(client.id, {
                id: client.id,
                name: client.name,
                key: client.key,
                isActive: value,
            });
            Object.assign(client, toClientModel(response.data));
        } catch (requestError) {
            client.isActive = previous;
            toast.add({
                severity: 'error',
                summary: 'Не удалось изменить систему',
                detail: getApiErrorMessage(requestError),
                life: 4000,
            });
        } finally {
            updatingIds.delete(client.id);
        }
    };

    const copyClientKey = async (client) => {
        try {
            await navigator.clipboard.writeText(client.key);
            toast.add({
                severity: 'success',
                summary: 'Ключ скопирован',
                detail: client.name,
                life: 2000,
            });
        } catch {
            toast.add({
                severity: 'error',
                summary: 'Не удалось скопировать',
                detail: 'Буфер обмена недоступен.',
                life: 2500,
            });
        }
    };

    const openDeleteDialog = (client) => {
        deleteDialog.client = client;
        deleteDialog.visible = true;
    };

    const confirmDelete = async () => {
        if (!canDelete.value || !deleteDialog.client) return;

        deleting.value = true;

        try {
            await deleteBrsClient(deleteDialog.client.id);
            clients.value = clients.value.filter((client) => client.id !== deleteDialog.client.id);
            deleteDialog.visible = false;
            deleteDialog.client = null;
            toast.add({ severity: 'success', summary: 'Система удалена', life: 3000 });
        } catch (requestError) {
            toast.add({
                severity: 'error',
                summary: 'Не удалось удалить систему',
                detail: getApiErrorMessage(requestError),
                life: 4000,
            });
        } finally {
            deleting.value = false;
        }
    };

    const canCreate = ref(false);
    const canUpdate = ref(false);
    const canDelete = ref(false);

    return {
        clients,
        loading,
        error,
        errorDetail,
        saving,
        deleting,
        updatingIds,
        clientDialog,
        deleteDialog,
        activeClientsCount,
        canCreate,
        canUpdate,
        canDelete,
        loadClients,
        openClientDialog,
        validateClient,
        submitClient,
        toggleClientActive,
        copyClientKey,
        openDeleteDialog,
        confirmDelete,
    };
}
