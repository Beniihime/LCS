<template>
    <div class="">
        <!-- Заявки InfraManager -->
        <div class="service-card mt-3">

            <!-- Модальное окно для подробной информации -->
            <Dialog v-model:visible="isDialogVisible" maximizable modal :style="{ width: '100%', maxWidth: '84rem' }" @hide="handleDialogHide">
                <Transition name="content-fade" mode="out-in">
                  <div key="infra-calls-me-error" v-if="errorOccurred" class="error-message">
                    <p>Произошла ошибка при загрузке данных</p>
                  </div>

                  <div key="infra-calls-me-content" v-else-if="selectedCall" class="call-detail-view">
                    <header class="detail-hero">
                      <div class="detail-hero-main">
                        <div class="detail-eyebrow">
                          <span class="detail-number">№{{ selectedCall.number }}</span>
                          <span v-if="selectedCall.callType" class="detail-type">{{ selectedCall.callType }}</span>
                        </div>
                        <h2 class="detail-title">{{ detailTitle }}</h2>
                        <div class="detail-meta">
                          <span v-if="selectedCall.utcDateCreated" class="detail-meta-chip">
                            <i class="pi pi-calendar" aria-hidden="true"></i>
                            {{ formatDetailDate(selectedCall.utcDateCreated) }}
                          </span>
                          <span v-if="selectedCall.serviceName" class="detail-meta-chip detail-meta-chip--wide" :title="selectedCall.serviceName">
                            <i class="pi pi-cog" aria-hidden="true"></i>
                            <span v-html="selectedCall.serviceName"></span>
                          </span>
                          <span v-if="selectedCall.priorityName" class="detail-meta-chip">
                            <i class="pi pi-flag" aria-hidden="true"></i>
                            {{ selectedCall.priorityName }}
                          </span>
                        </div>
                      </div>

                      <div class="detail-status">
                        <span class="detail-status-label">Текущий статус</span>
                        <div class="detail-status-row">
                          <Tag
                            :value="selectedCall.entityStateName"
                            :severity="getStatusSeverity(selectedCall.entityStateName)"
                            :icon="getStatusIcon(selectedCall.entityStateName)"
                            class="detail-status-tag"
                          />
                          <Button
                            v-if="canEditStatement"
                            icon="pi pi-pencil"
                            text
                            rounded
                            severity="secondary"
                            size="small"
                            aria-label="Изменить статус"
                            :loading="statementSaving || statementLoading"
                            @click="openStatementMenu"
                          />
                          <Menu ref="statementMenuRef" :model="statementMenuItems" :popup="true">
                            <template #item="{ item, props }">
                              <button type="button" v-bind="props.action" class="statement-menu-item">
                                <Tag :value="item.label" :severity="item.severity" :icon="item.icon" />
                              </button>
                            </template>
                          </Menu>
                        </div>
                      </div>
                    </header>

                    <section class="lifecycle-card" aria-label="Этапы заявки">
                      <div class="lifecycle-head">
                        <div>
                          <span class="lifecycle-eyebrow">Путь заявки</span>
                          <h3>Прогресс выполнения</h3>
                        </div>
                        <span class="lifecycle-progress">{{ completedStageCount }} из {{ lifecycleStages.length }}</span>
                      </div>
                      <div class="lifecycle-scroll">
                        <ol class="lifecycle-track" :class="{ 'is-live': !isCallClosed }">
                          <li
                            v-for="(stage, index) in lifecycleStages"
                            :key="stage.key"
                            class="lifecycle-stage"
                            :class="`is-${stage.state}`"
                            :style="{ '--stage-index': index }"
                            :aria-current="stage.state === 'current' ? 'step' : undefined"
                          >
                            <span class="lifecycle-date">{{ stage.dateLabel }}</span>
                            <span class="lifecycle-stem" aria-hidden="true"></span>
                            <span class="lifecycle-segment" aria-hidden="true">
                              <span class="lifecycle-segment-fill"></span>
                            </span>
                            <span class="lifecycle-stem" aria-hidden="true"></span>
                            <span class="lifecycle-label">{{ stage.label }}</span>
                          </li>
                        </ol>
                      </div>
                    </section>

                    <Tabs value="0" class="detail-tabs">
                    <TabList>
                      <Tab value="0" as="div">
                        <i class="pi pi-cog"></i>
                        <span class="ms-2">Общее</span>
                      </Tab>
                      <Tab value="1" as="div" :disabled="documents.length < 1">
                        <i class="pi pi-folder"></i>
                        <span class="ms-2">Файлы</span>
                      </Tab>
                      <Tab value="2" as="div" :disabled="negotiations.length < 1">
                        <i class="pi pi-thumbs-up"></i>
                        <span class="ms-2">Согласование</span>
                      </Tab>
                    </TabList>

                    <TabPanels>
                      <TabPanel value="0">
                        <div class="detail-grid">
                          <div class="detail-column">
                            <section class="detail-card detail-card--description">
                              <div class="detail-card-head">
                                <span class="detail-card-icon"><i class="pi pi-align-left" aria-hidden="true"></i></span>
                                <div>
                                  <h4>Описание</h4>
                                  <p class="detail-card-sub">Суть обращения и решение</p>
                                </div>
                                <Button
                                  v-if="canEditSolution"
                                  icon="pi pi-pencil"
                                  text
                                  rounded
                                  severity="secondary"
                                  aria-label="Редактировать описание"
                                  @click="openEditBasicInfo"
                                />
                              </div>
                              <p v-if="selectedCall.fullName" class="detail-subject" v-html="selectedCall.fullName"></p>
                              <div v-if="selectedCall.description" class="detail-prose" v-html="selectedCall.description"></div>
                              <p v-else class="detail-empty">Описание не заполнено</p>
                              <div v-if="selectedCall.solution" class="detail-solution">
                                <span class="detail-solution-label">
                                  <i class="pi pi-check-circle" aria-hidden="true"></i>
                                  Решение
                                </span>
                                <div class="detail-prose override-color" v-html="selectedCall.solution"></div>
                              </div>
                            </section>

                            <section class="detail-card">
                              <div class="detail-card-head">
                                <span class="detail-card-icon"><i class="pi pi-cog" aria-hidden="true"></i></span>
                                <div>
                                  <h4>Сервис</h4>
                                  <p class="detail-card-sub">Категория и элемент обслуживания</p>
                                </div>
                              </div>
                              <div v-if="hasServiceDetails" class="detail-meta-grid">
                                <div v-if="selectedCall.serviceCategoryName" class="detail-meta-item detail-meta-item--wide">
                                  <span>Категория</span>
                                  <span class="detail-meta-value" v-html="selectedCall.serviceCategoryName"></span>
                                </div>
                                <div v-if="selectedCall.serviceName" class="detail-meta-item detail-meta-item--wide">
                                  <span>Сервис</span>
                                  <span class="detail-meta-value" v-html="selectedCall.serviceName"></span>
                                </div>
                                <div v-if="selectedCall.servicePlaceName" class="detail-meta-item">
                                  <span>Место сервиса</span>
                                  <span class="detail-meta-value" v-html="selectedCall.servicePlaceName"></span>
                                </div>
                                <div v-if="selectedCall.serviceItemName" class="detail-meta-item detail-meta-item--wide">
                                  <span>Элемент сервиса</span>
                                  <span class="detail-meta-value" v-html="selectedCall.serviceItemName"></span>
                                </div>
                                <div v-if="selectedCall.serviceAttendanceName" class="detail-meta-item">
                                  <span>Исполнитель</span>
                                  <span class="detail-meta-value" v-html="selectedCall.serviceAttendanceName"></span>
                                </div>
                              </div>
                              <p v-else class="detail-empty">Данные о сервисе не указаны</p>
                            </section>
                          </div>

                          <div class="detail-column">
                            <section class="detail-card">
                              <div class="detail-card-head">
                                <span class="detail-card-icon"><i class="pi pi-users" aria-hidden="true"></i></span>
                                <div>
                                  <h4>Ответственные</h4>
                                  <p class="detail-card-sub">Люди, связанные с заявкой</p>
                                </div>
                                <Button
                                  v-if="canEditParticipants"
                                  icon="pi pi-pencil"
                                  text
                                  rounded
                                  severity="secondary"
                                  aria-label="Изменить ответственных"
                                  @click="openEditParticipants"
                                />
                              </div>
                              <div v-if="responsiblePeople.length" class="people-list">
                                <div v-for="person in responsiblePeople" :key="person.role" class="person-row">
                                  <span class="person-avatar" aria-hidden="true">{{ person.initials }}</span>
                                  <div class="person-info">
                                    <span class="person-name">{{ person.name }}</span>
                                    <span class="person-role">{{ person.role }}</span>
                                  </div>
                                </div>
                              </div>
                              <p v-else class="detail-empty">Ответственные не назначены</p>
                            </section>

                            <section class="detail-card">
                              <div class="detail-card-head">
                                <span class="detail-card-icon"><i class="pi pi-sliders-h" aria-hidden="true"></i></span>
                                <div>
                                  <h4>Детали</h4>
                                  <p class="detail-card-sub">Параметры и контрольные даты</p>
                                </div>
                              </div>
                              <div v-if="hasDetailFields" class="detail-meta-grid">
                                <div v-if="selectedCall.callType" class="detail-meta-item">
                                  <span>Тип заявки</span>
                                  <span class="detail-meta-value" v-html="selectedCall.callType"></span>
                                </div>
                                <div v-if="selectedCall.receiptTypeName" class="detail-meta-item">
                                  <span>Тип приема</span>
                                  <span class="detail-meta-value" v-html="selectedCall.receiptTypeName"></span>
                                </div>
                                <div v-if="selectedCall.urgencyName" class="detail-meta-item">
                                  <span>Срочность</span>
                                  <span class="detail-meta-value" v-html="selectedCall.urgencyName"></span>
                                </div>
                                <div v-if="selectedCall.influenceName" class="detail-meta-item">
                                  <span>Влияние</span>
                                  <span class="detail-meta-value" v-html="selectedCall.influenceName"></span>
                                </div>
                                <div v-if="selectedCall.priorityName" class="detail-meta-item">
                                  <span>Приоритет</span>
                                  <span class="detail-meta-value" v-html="selectedCall.priorityName"></span>
                                </div>
                                <div v-if="selectedCall.utcDatePromised" class="detail-meta-item detail-meta-item--wide">
                                  <span>Обещанное выполнение</span>
                                  <strong>{{ formatDetailDate(selectedCall.utcDatePromised) }}</strong>
                                </div>
                                <div v-if="selectedCall.utcDateModified" class="detail-meta-item detail-meta-item--wide">
                                  <span>Последнее изменение</span>
                                  <strong>{{ formatDetailDate(selectedCall.utcDateModified) }}</strong>
                                </div>
                              </div>
                              <p v-else class="detail-empty">Дополнительных данных нет</p>
                            </section>
                          </div>
                        </div>
                      </TabPanel>
                      <TabPanel value="1">
                        <div v-if="documents.length > 0" class="documents-section">
                          <div v-for="document in documents" :key="document.id" class="document-card">
                            <div class="row align-items-center justify-content-between">
                              <div class="col-auto">
                                <h5>{{ document.name }}</h5>
                                <p>Размер: {{ formatFileSize(document.size) }}</p>
                                <p>Дата загрузки: {{ formatUTCToOmsk(document.utcDateCreated) }}</p>
                              </div>
                              <div class="col-auto">
                                <Button
                                  icon="pi pi-download"
                                  text
                                  rounded
                                  :loading="downloadingDocumentId === document.id"
                                  @click="downloadDocument(document)"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                        <p v-else>Документы отсутствуют</p>
                      </TabPanel>

                      <TabPanel value="2">
                        <div v-if="negotiations.length > 0" class="negotiations-container">
                          <div v-for="negotiation in negotiations" :key="negotiation.id" class="negotiation-card">
                            <h5 class="negotiation-title">
                              <i class="pi pi-thumbs-up me-2"></i>Тема: {{ negotiation.theme }}
                            </h5>
                            <div class="negotiation-details">
                              <p><strong>Участник:</strong> {{ negotiation.fullName }}</p>
                              <p><strong>Статус:</strong>
                                <Tag :value="negotiation.statusString" :severity="getStatusSeverity(negotiation.statusString)" class="status-tag"/>
                              </p>
                              <p><strong>Дата начала:</strong> {{ formatUTCToOmsk(negotiation.utcDateVoteStart) }}</p>
                              <p><strong>Дата окончания:</strong> {{ formatUTCToOmsk(negotiation.utcDateVoteEnd) }}</p>
                            </div>
                            <div v-if="negotiation.userList.length" class="user-list">
                              <h6 class="user-list-title">Список пользователей:</h6>
                              <ul>
                                <div v-for="user in negotiation.userList" :key="user.userId" class="user-item">
                                  <i class="pi pi-user me-2"></i>{{ user.userFullName }} - {{ user.positionName }} ({{ user.subdivisionName }})
                                </div>
                              </ul>
                            </div>
                          </div>
                        </div>
                        <p v-else>Согласования отсутствуют</p>
                      </TabPanel>

                    </TabPanels>
                    </Tabs>
                  </div>

                  <div
                    key="infra-calls-me-skeleton"
                    v-else
                    class="detail-skeleton"
                    aria-busy="true"
                    aria-label="Загрузка заявки"
                  >
                    <header class="detail-hero">
                      <div class="detail-hero-main">
                        <div class="detail-eyebrow">
                          <Skeleton width="4.5rem" height="0.7rem" borderRadius="6px" />
                          <Skeleton width="6rem" height="1.15rem" borderRadius="999px" />
                        </div>
                        <Skeleton width="72%" height="1.7rem" borderRadius="8px" class="detail-skeleton-title" />
                        <div class="detail-meta">
                          <Skeleton width="8rem" height="1.65rem" borderRadius="0.55rem" />
                          <Skeleton width="11rem" height="1.65rem" borderRadius="0.55rem" />
                          <Skeleton width="6.5rem" height="1.65rem" borderRadius="0.55rem" />
                        </div>
                      </div>
                      <div class="detail-status">
                        <Skeleton width="5.5rem" height="0.65rem" borderRadius="6px" />
                        <Skeleton width="7rem" height="1.7rem" borderRadius="999px" />
                      </div>
                    </header>

                    <section class="lifecycle-card">
                      <div class="lifecycle-head">
                        <div>
                          <Skeleton width="6rem" height="0.65rem" borderRadius="6px" />
                          <Skeleton width="10.5rem" height="1.2rem" borderRadius="6px" />
                        </div>
                        <Skeleton width="3.4rem" height="1.4rem" borderRadius="999px" />
                      </div>
                      <div class="lifecycle-scroll">
                        <div class="lifecycle-track lifecycle-track--skeleton">
                          <div v-for="item in 5" :key="`detail-stage-skeleton-${item}`" class="lifecycle-stage">
                            <Skeleton width="3.4rem" height="0.65rem" borderRadius="6px" />
                            <span class="lifecycle-stem" aria-hidden="true"></span>
                            <Skeleton width="100%" height="8px" borderRadius="999px" />
                            <span class="lifecycle-stem" aria-hidden="true"></span>
                            <Skeleton width="4rem" height="0.65rem" borderRadius="6px" />
                          </div>
                        </div>
                      </div>
                    </section>

                    <div class="detail-skeleton-tabs">
                      <Skeleton width="5rem" height="1.9rem" borderRadius="8px" />
                      <Skeleton width="4.5rem" height="1.9rem" borderRadius="8px" />
                      <Skeleton width="6.5rem" height="1.9rem" borderRadius="8px" />
                    </div>

                    <div class="detail-grid">
                      <div class="detail-column">
                        <section class="detail-card">
                          <div class="detail-card-head">
                            <Skeleton shape="circle" size="2rem" />
                            <div>
                              <Skeleton width="7rem" height="0.95rem" borderRadius="6px" />
                              <Skeleton width="11rem" height="0.7rem" borderRadius="6px" />
                            </div>
                          </div>
                          <div class="detail-skeleton-lines">
                            <Skeleton width="100%" height="0.78rem" borderRadius="6px" />
                            <Skeleton width="94%" height="0.78rem" borderRadius="6px" />
                            <Skeleton width="88%" height="0.78rem" borderRadius="6px" />
                            <Skeleton width="61%" height="0.78rem" borderRadius="6px" />
                          </div>
                        </section>

                        <section class="detail-card">
                          <div class="detail-card-head">
                            <Skeleton shape="circle" size="2rem" />
                            <div>
                              <Skeleton width="5.5rem" height="0.95rem" borderRadius="6px" />
                              <Skeleton width="9rem" height="0.7rem" borderRadius="6px" />
                            </div>
                          </div>
                          <div class="detail-skeleton-lines">
                            <Skeleton width="100%" height="0.78rem" borderRadius="6px" />
                            <Skeleton width="76%" height="0.78rem" borderRadius="6px" />
                          </div>
                        </section>
                      </div>

                      <div class="detail-column">
                        <section class="detail-card">
                          <div class="detail-card-head">
                            <Skeleton shape="circle" size="2rem" />
                            <div>
                              <Skeleton width="7.5rem" height="0.95rem" borderRadius="6px" />
                              <Skeleton width="10rem" height="0.7rem" borderRadius="6px" />
                            </div>
                          </div>
                          <div class="detail-skeleton-people">
                            <div v-for="item in 3" :key="`detail-person-skeleton-${item}`" class="detail-skeleton-person">
                              <Skeleton shape="circle" size="2.25rem" />
                              <div>
                                <Skeleton width="8rem" height="0.78rem" borderRadius="6px" />
                                <Skeleton width="5.5rem" height="0.65rem" borderRadius="6px" />
                              </div>
                            </div>
                          </div>
                        </section>

                        <section class="detail-card">
                          <div class="detail-card-head">
                            <Skeleton shape="circle" size="2rem" />
                            <div>
                              <Skeleton width="6rem" height="0.95rem" borderRadius="6px" />
                              <Skeleton width="9.5rem" height="0.7rem" borderRadius="6px" />
                            </div>
                          </div>
                          <div class="detail-skeleton-lines">
                            <Skeleton width="100%" height="0.78rem" borderRadius="6px" />
                            <Skeleton width="82%" height="0.78rem" borderRadius="6px" />
                            <Skeleton width="55%" height="0.78rem" borderRadius="6px" />
                          </div>
                        </section>
                      </div>
                    </div>
                  </div>
                </Transition>
            </Dialog>
            <EditCallParticipantsModal ref="editParticipantsModal" @saved="handleParticipantsSaved" />
            <EditCallBasicInformationModal ref="editBasicInfoModal" @saved="handleBasicInfoSaved" />
        </div>
    </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import axiosInstance from '@/utils/axios.js';
import { useInfraCallDetails } from '@/components/InfraManager/composables/useInfraCallDetails.js';
import { usePermissionStore } from '@/stores/permissions.js';
import EditCallParticipantsModal from '@/components/InfraManager/EditCallParticipantsModal.vue';
import EditCallBasicInformationModal from '@/components/InfraManager/EditCallBasicInformationModal.vue';
import { getInfraStatusIcon, getInfraStatusSeverity } from '@/utils/infraStatus.js';
import { formatDateOmskFromUtcString, formatFileSize } from '@/utils/date.js';
import {
  USE_MOCK_DATA,
  getInfraManagerCallById,
  getRequestMockById,
} from '@/config/mockRuntime.js';

const props = defineProps({
  detailsBasePath: {
    type: String,
    default: '/api/infra-manager/users/me/calls',
  },
});
const emit = defineEmits(['close']);

const permissionStore = usePermissionStore();
const canEditParticipants = computed(() =>
  permissionStore.hasPermission('InfraManager_Owner', 'Update')
  || permissionStore.hasPermission('InfraManager_Executor', 'Update')
  || permissionStore.hasPermission('InfraManager_Accomplisher', 'Update')
);
const editParticipantsModal = ref(null);

const canEditSolution = computed(() => permissionStore.hasPermission('InfraManager_Solution', 'Update'));
const editBasicInfoModal = ref(null);

const canEditStatement = computed(() =>
  permissionStore.hasPermission('InfraManager_Call_Statement', 'Update')
  && permissionStore.hasPermission('InfraManager_Call_Statement', 'Read')
);

// Изменение статуса через выпадающий список у карандаша
const statements = ref([]);
const statementLoading = ref(false);
const statementSaving = ref(false);
const statementMenuRef = ref(null);

const fetchStatements = async (callId) => {
  statementLoading.value = true;
  try {
    const response = await axiosInstance.get(`/api/infra-manager/calls/${callId}/statement`);
    statements.value = response.data;
    return true;
  } catch (error) {
    console.debug('Ошибка при загрузке доступных статусов:', error);
    statements.value = [];
    window.dispatchEvent(new CustomEvent('toast', {
      detail: {
        severity: 'error',
        summary: 'Заявки',
        detail: 'Не удалось загрузить доступные статусы',
      },
    }));
    return false;
  } finally {
    statementLoading.value = false;
  }
};

const onStatementSelect = async (newStateId) => {
  if (!selectedCall.value || newStateId == null) return;

  const prevEntityStateName = selectedCall.value.entityStateName;
  const prevStatement = statements.value.find((s) => s.text === prevEntityStateName);
  if (prevStatement && prevStatement.stateId === newStateId) return;

  statementSaving.value = true;
  try {
    await axiosInstance.put(
      `/api/infra-manager/calls/${selectedCall.value.id}/statement`,
      JSON.stringify(newStateId),
      { headers: { 'Content-Type': 'application/json' } },
    );

    const chosen = statements.value.find((s) => s.stateId === newStateId);
    if (chosen) {
      selectedCall.value = { ...selectedCall.value, entityStateName: chosen.text };
    }

    if (!USE_MOCK_DATA) {
      const refreshed = await refreshCall();
      if (!refreshed && chosen) {
        selectedCall.value = { ...selectedCall.value, entityStateName: chosen.text };
      }
    }

    window.dispatchEvent(new CustomEvent('toast', {
      detail: {
        severity: 'success',
        summary: 'Заявки',
        detail: 'Статус успешно обновлён',
      },
    }));
  } catch (error) {
    console.debug('Ошибка при обновлении статуса:', error);
    window.dispatchEvent(new CustomEvent('toast', {
      detail: {
        severity: 'error',
        summary: 'Заявки',
        detail: 'Не удалось обновить статус',
      },
    }));
  } finally {
    statementSaving.value = false;
  }
};

const statementMenuItems = computed(() => {
  if (statementLoading.value) {
    return [{ label: 'Загрузка статусов…', disabled: true }];
  }
  return statements.value.map((s) => ({
    label: s.text,
    severity: getInfraStatusSeverity(s.text),
    icon: getInfraStatusIcon(s.text),
    command: () => onStatementSelect(s.stateId),
  }));
});

const openStatementMenu = async (event) => {
  if (!selectedCall.value) return;
  statementMenuRef.value?.toggle(event);
  if (!statements.value.length && !statementLoading.value) {
    const ok = await fetchStatements(selectedCall.value.id);
    if (!ok) statementMenuRef.value?.hide();
  }
};

const lastCalls = ref([]);  // Список последних заявок
const isCallsVisible = ref(false);
const {
  isDialogVisible,
  selectedCall,
  documents,
  errorOccurred,
  negotiations,
  downloadingDocumentId,
  openCallDetails,
  refreshCall,
  closeDialog,
  downloadDocument,
  fetchUserFullName,
} = useInfraCallDetails({
  axiosInstance,
  loadCallById: async (callId) => {
    if (USE_MOCK_DATA) {
      const mockCall = getInfraManagerCallById?.(callId) || getRequestMockById?.(callId);
      if (mockCall) return mockCall;
    }

    const response = await axiosInstance.get(`${props.detailsBasePath}/${callId}`);
    return response.data;
  },
});

watch(selectedCall, () => {
  statements.value = [];
});

const getStatusSeverity = getInfraStatusSeverity;
const getStatusIcon = getInfraStatusIcon;
const formatUTCToOmsk = formatDateOmskFromUtcString;

const stripHtml = (value) => String(value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const parseDetailDate = (value) => {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;

  if (typeof value === 'number') {
    return new Date(value < 1e12 ? value * 1000 : value);
  }

  const numeric = Number(value);
  if (!Number.isNaN(numeric) && String(value).trim() !== '') {
    return new Date(numeric < 1e12 ? numeric * 1000 : numeric);
  }

  const normalized = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}Z`;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDetailDate = (value) => {
  const date = parseDetailDate(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat('ru-RU', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Omsk',
  }).format(date);
};

const formatStageDate = (value) => {
  const date = parseDetailDate(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Omsk',
  }).format(date).replace('.', '');
};

const LIFECYCLE_STAGES = [
  { key: 'registered', label: 'Инициирована', dateKey: 'utcDateRegistered' },
  { key: 'registered', label: 'Зарегистрирована', dateKey: 'utcDateRegistered' },
  { key: 'opened', label: 'Открыта', dateKey: 'utcDateOpened' },
  { key: 'accomplished', label: 'Выполнена', dateKey: 'utcDateAccomplished' },
  { key: 'closed', label: 'Закрыта', dateKey: 'utcDateClosed' },
];

const STATUS_STAGE_INDEX = new Map([
  ['инициирована', 0],
  ['зарегистрирована', 1],
  ['открыта', 2],
  ['выполнена', 3],
  ['закрыта', 4],
]);

const lifecycleStages = computed(() => {
  const call = selectedCall.value;
  if (!call) return [];

  const stages = LIFECYCLE_STAGES.map((stage) => {
    const date = parseDetailDate(call[stage.dateKey]);
    return {
      ...stage,
      date,
      dateLabel: date ? formatStageDate(call[stage.dateKey]) : '—',
    };
  });

  const lastDatedIndex = stages.reduce((last, stage, index) => (stage.date ? index : last), -1);
  const statusStageIndex = STATUS_STAGE_INDEX.get(String(call.entityStateName || '').trim().toLowerCase()) ?? -1;
  const lastReachedIndex = Math.max(lastDatedIndex, statusStageIndex);
  const isComplete = lastReachedIndex === stages.length - 1;

  return stages.map((stage, index) => {
    let state = 'upcoming';
    if (index <= lastReachedIndex) state = index === lastReachedIndex && !isComplete ? 'current' : 'done';

    return { ...stage, state };
  });
});

const completedStageCount = computed(() => lifecycleStages.value.filter((stage) => stage.date).length);

const isCallClosed = computed(() => {
  const call = selectedCall.value;
  if (!call) return false;
  if (call.utcDateClosed) return true;
  return String(call.entityStateName || '').toLowerCase().includes('закрыт');
});

const detailTitle = computed(() => {
  const call = selectedCall.value;
  if (!call) return 'Заявка';
  const subject = stripHtml(call.fullName);
  if (subject) return subject;
  const description = stripHtml(call.description);
  return description ? `${description.slice(0, 96)}${description.length > 96 ? '…' : ''}` : 'Заявка';
});

const hasServiceDetails = computed(() => {
  const call = selectedCall.value;
  if (!call) return false;
  return Boolean(call.serviceCategoryName || call.serviceName || call.servicePlaceName || call.serviceItemName || call.serviceAttendanceName);
});

const hasDetailFields = computed(() => {
  const call = selectedCall.value;
  if (!call) return false;
  return Boolean(call.callType || call.receiptTypeName || call.urgencyName || call.influenceName || call.priorityName || call.utcDatePromised || call.utcDateModified);
});

const getInitials = (value) => {
  const words = stripHtml(value).split(' ').filter(Boolean);
  if (!words.length) return '—';
  return words.slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join('');
};

const responsiblePeople = computed(() => {
  const call = selectedCall.value;
  if (!call) return [];
  return [
    ['initiatorFullName', 'Инициатор'],
    ['clientFullName', 'Клиент'],
    ['ownerFullName', 'Владелец'],
    ['executorFullName', 'Исполнитель'],
    ['accomplisherFullName', 'Выполнивший'],
  ]
    .filter(([key]) => call[key])
    .map(([key, role]) => ({
      role,
      name: stripHtml(call[key]),
      initials: getInitials(call[key]),
    }));
});

const handleDialogHide = () => {
  closeDialog();
  emit('close');
};

const openEditParticipants = () => {
  if (!selectedCall.value) return;
  editParticipantsModal.value?.openModal({
    id: selectedCall.value.id,
    ownerId: selectedCall.value.ownerID,
    executorId: selectedCall.value.executorID,
    accomplisherId: selectedCall.value.accomplisherID,
  });
};

const handleParticipantsSaved = async () => {
  if (!selectedCall.value) return;
  const callId = selectedCall.value.id;
  const callData = await (async () => {
    try {
      const response = await axiosInstance.get(`${props.detailsBasePath}/${callId}`);
      return response.data;
    } catch (error) {
      console.debug('Ошибка при обновлении данных заявки:', error);
      return null;
    }
  })();
  if (!callData) return;

  const [initiatorFullName, clientFullName, ownerFullName, executorFullName, accomplisherFullName] = await Promise.all([
    fetchUserFullName(callData.initiatorID),
    fetchUserFullName(callData.clientID),
    fetchUserFullName(callData.ownerID),
    fetchUserFullName(callData.executorID),
    fetchUserFullName(callData.accomplisherID),
  ]);

  selectedCall.value = {
    ...callData,
    initiatorFullName,
    clientFullName,
    ownerFullName,
    executorFullName,
    accomplisherFullName,
  };
};

const openEditBasicInfo = () => {
  if (!selectedCall.value) return;
  editBasicInfoModal.value?.openModal({
    id: selectedCall.value.id,
    solution: selectedCall.value.solution,
  });
};

const handleBasicInfoSaved = async () => {
  if (!selectedCall.value) return;
  try {
    const response = await axiosInstance.get(`${props.detailsBasePath}/${selectedCall.value.id}`);
    selectedCall.value = {
      ...selectedCall.value,
      solution: response.data.solution,
    };
  } catch (error) {
    console.debug('Ошибка при обновлении данных заявки:', error);
  }
};

// Загрузить последние заявки или скрыть их по повторному нажатию
const fetchCallsInfo = async () => {
  if (isCallsVisible.value) {
    isCallsVisible.value = false;
  } else {
    try {
      const callsResponse = await axiosInstance.get('/api/infra-manager/users/me/calls');
      lastCalls.value = callsResponse.data;
      isCallsVisible.value = true; 
    } catch (error) {
      console.debug('Ошибка при загрузке информации о заявке: ', error);
    }
  }
}

defineExpose({ openCallDetails });
</script>

<style scoped>
.service-card {
  border-radius: 24px;
  border: 2px solid var(--p-grey-4);
  transition: all 0.5s;
  width: 100%;
  padding: 30px;
  display: none;
}

.call-detail-view {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  min-width: 0;
  color: var(--p-text-color);
}

.detail-hero {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1.25rem;
  padding: 1rem 1.2rem;
  border: 1px solid var(--p-grey-4);
  border-radius: 1.25rem;
  background:
    linear-gradient(135deg, var(--p-grey-7) 0%, transparent 62%),
    var(--p-bg-color-1, #fff);
}

.detail-hero-main {
  min-width: 0;
}

.detail-eyebrow {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.detail-number {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--p-primary-color);
}

.detail-type {
  padding: 0.18rem 0.5rem;
  border-radius: 999px;
  background: var(--p-grey-7);
  color: var(--p-grey-1, #6b7280);
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.detail-title {
  margin: 0.35rem 0 0.55rem;
  font-size: clamp(1.25rem, 2.2vw, 1.7rem);
  font-weight: 700;
  line-height: 1.22;
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;
}

.detail-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.detail-meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.38rem;
  max-width: 100%;
  padding: 0.32rem 0.62rem;
  border: 1px solid var(--p-grey-4);
  border-radius: 0.55rem;
  background: var(--p-bg-color-1, #fff);
  color: var(--p-grey-1, #6b7280);
  font-size: 0.76rem;
  line-height: 1.3;
}

.detail-meta-chip .pi {
  color: var(--p-primary-color);
  font-size: 0.76rem;
}

.detail-meta-chip--wide {
  max-width: 24rem;
}

.detail-meta-chip--wide span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.detail-status {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  flex-shrink: 0;
  gap: 0.4rem;
}

.detail-status-label {
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--p-grey-1, #6b7280);
}

.detail-status-row {
  display: flex;
  align-items: center;
  gap: 0.2rem;
}

.detail-status-tag {
  font-weight: 600;
}

.lifecycle-card {
  padding: 0.9rem 1.1rem 1rem;
  border: 1px solid var(--p-grey-4);
  border-radius: 1.25rem;
  background:
    linear-gradient(180deg, var(--p-grey-7) 0%, transparent 62%),
    var(--p-bg-color-1, #fff);
}

.lifecycle-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.lifecycle-eyebrow {
  display: block;
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--p-grey-1, #6b7280);
}

.lifecycle-head h3 {
  margin: 0.18rem 0 0;
  font-size: 0.98rem;
  font-weight: 650;
}

.lifecycle-progress {
  flex-shrink: 0;
  padding: 0.28rem 0.55rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--p-primary-color) 11%, transparent);
  color: var(--p-primary-color);
  font-size: 0.72rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.lifecycle-scroll {
  overflow-x: auto;
  margin-top: 0.7rem;
  padding: 0.15rem 0 0.05rem;
  scrollbar-width: thin;
}

.lifecycle-track {
  display: grid;
  grid-template-columns: repeat(5, minmax(6.5rem, 1fr));
  column-gap: 0.45rem;
  min-width: 35rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.lifecycle-stage {
  display: grid;
  grid-template-rows: auto 10px 8px 10px auto;
  justify-items: center;
  min-width: 0;
  text-align: center;
}

.lifecycle-date {
  max-width: 100%;
  padding: 0.18rem 0.48rem;
  border: 1px solid var(--p-grey-4);
  border-radius: 999px;
  background: var(--p-bg-color-1, #fff);
  color: var(--p-grey-1, #6b7280);
  font-size: 0.64rem;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.lifecycle-stem {
  width: 1px;
  height: 10px;
  background: var(--p-grey-4);
}

.lifecycle-segment {
  position: relative;
  width: 100%;
  height: 8px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--p-grey-5, #e5e7eb);
}

.lifecycle-segment-fill {
  position: relative;
  display: block;
  width: 0;
  height: 100%;
  overflow: hidden;
  border-radius: inherit;
  background: var(--p-primary-color);
  transition: width 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

.lifecycle-track.is-live .lifecycle-stage.is-done .lifecycle-segment-fill::after,
.lifecycle-track.is-live .lifecycle-stage.is-current .lifecycle-segment-fill::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 55%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    color-mix(in srgb, #ffffff 52%, transparent) 50%,
    transparent 100%
  );
  transform: translateX(-130%);
  animation: lifecycle-light 4.2s ease-in-out infinite;
  animation-delay: calc(var(--stage-index, 0) * 0.45s);
}

@keyframes lifecycle-light {
  0% {
    transform: translateX(-130%);
  }

  55%,
  100% {
    transform: translateX(250%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .lifecycle-track.is-live .lifecycle-stage.is-done .lifecycle-segment-fill::after,
  .lifecycle-track.is-live .lifecycle-stage.is-current .lifecycle-segment-fill::after {
    animation: none;
    opacity: 0;
  }
}

.lifecycle-label {
  margin-top: 0.2rem;
  color: var(--p-grey-1, #6b7280);
  font-size: 0.72rem;
  font-weight: 600;
  line-height: 1.25;
}

.lifecycle-stage.is-done .lifecycle-stem,
.lifecycle-stage.is-current .lifecycle-stem {
  background: var(--p-primary-color);
}

.lifecycle-stage.is-done .lifecycle-segment-fill {
  width: 100%;
}

.lifecycle-stage.is-current .lifecycle-segment-fill {
  width: 100%;
}

.lifecycle-stage.is-done .lifecycle-label,
.lifecycle-stage.is-current .lifecycle-label {
  color: var(--p-text-color);
}

.lifecycle-stage.is-current .lifecycle-label {
  color: var(--p-primary-color);
}

.lifecycle-stage.is-done .lifecycle-date {
  color: var(--p-text-color);
}

.lifecycle-stage.is-current .lifecycle-date {
  border-color: color-mix(in srgb, var(--p-primary-color) 34%, transparent);
  background: color-mix(in srgb, var(--p-primary-color) 9%, transparent);
  color: var(--p-primary-color);
  font-weight: 600;
}

.detail-tabs {
  margin-top: 0.15rem;
}

:deep(.p-tabs) {
  background: transparent;
}

:deep(.p-tablist) {
  border-bottom: 1px solid var(--p-grey-4);
  background: transparent;
}

:deep(.p-tab) {
  padding: 0.7rem 0.9rem;
  color: var(--p-grey-1, #6b7280);
  font-size: 0.84rem;
}

:deep(.p-tab-active) {
  color: var(--p-primary-color);
}

:deep(.p-tablist-active-bar) {
  background: var(--p-primary-color);
}

:deep(.p-tabpanels) {
  padding: 0;
  background: transparent;
}

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(17rem, 1fr);
  gap: 0.8rem;
  padding-top: 0.8rem;
}

.detail-column {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  min-width: 0;
}

.detail-card {
  min-width: 0;
  padding: 0.95rem 1.05rem;
  border: 1px solid var(--p-grey-4);
  border-radius: 1rem;
  background: var(--p-bg-color-1, #fff);
}

.detail-card-head {
  display: flex;
  align-items: flex-start;
  gap: 0.7rem;
}

.detail-card-head > div {
  flex: 1;
  min-width: 0;
}

.detail-card-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  border-radius: 0.6rem;
  background: var(--p-grey-7);
  color: var(--p-primary-color);
  font-size: 0.9rem;
}

.detail-card-head h4 {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 650;
  line-height: 1.3;
}

.detail-card-sub {
  margin: 0.15rem 0 0;
  color: var(--p-grey-1, #6b7280);
  font-size: 0.72rem;
  line-height: 1.35;
}

.detail-subject {
  margin: 0.9rem 0 0;
  font-size: 0.94rem;
  font-weight: 600;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.detail-prose {
  margin-top: 0.55rem;
  color: var(--p-text-color);
  font-size: 0.88rem;
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.detail-prose :deep(p) {
  margin: 0.3em 0;
}

.detail-prose :deep(p:first-child) {
  margin-top: 0;
}

.detail-prose :deep(p:last-child) {
  margin-bottom: 0;
}

.detail-empty {
  margin: 0.8rem 0 0;
  color: var(--p-grey-1, #6b7280);
  font-size: 0.82rem;
}

.detail-solution {
  margin-top: 0.9rem;
  padding: 0.7rem 0.8rem;
  border-left: 2px solid var(--p-primary-color);
  border-radius: 0 0.7rem 0.7rem 0;
  background: var(--p-grey-7);
}

.detail-solution-label {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--p-primary-color);
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
}

.detail-meta-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.7rem 0.9rem;
  margin-top: 0.75rem;
}

.detail-meta-item {
  display: flex;
  flex-direction: column;
  gap: 0.18rem;
  min-width: 0;
}

.detail-meta-item > span:first-child {
  color: var(--p-grey-1, #6b7280);
  font-size: 0.66rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.detail-meta-value,
.detail-meta-item strong {
  color: var(--p-text-color);
  font-size: 0.86rem;
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.detail-meta-item--wide {
  grid-column: 1 / -1;
}

.people-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 0.9rem;
}

.person-row {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.5rem 0.55rem;
  border-radius: 0.7rem;
  background: var(--p-grey-7);
}

.person-avatar {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  background: var(--p-bg-color-1, #fff);
  color: var(--p-primary-color);
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.person-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.person-name {
  font-size: 0.84rem;
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.person-role {
  margin-top: 0.08rem;
  color: var(--p-grey-1, #6b7280);
  font-size: 0.68rem;
}

.detail-skeleton {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  min-width: 0;
}

.detail-skeleton-title {
  margin: 0.35rem 0 0.55rem;
}

.detail-skeleton-tabs {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding-bottom: 0.55rem;
  border-bottom: 1px solid var(--p-grey-4);
}

.detail-skeleton-lines {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 0.85rem;
}

.detail-skeleton-people {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  margin-top: 0.85rem;
}

.detail-skeleton-person {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.detail-skeleton-person > div {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.lifecycle-track--skeleton .lifecycle-stage {
  grid-template-rows: auto 10px 8px 10px auto;
}

.statement-menu-item {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border: 0;
  background: transparent;
  cursor: pointer;
  text-align: left;
}

.statement-menu-item:hover {
  background: var(--p-blue-500-low-op);
}

.statement-menu-item :deep(.p-tag) {
  margin: 0;
}

.override-color * {
  color: var(--p-text-color) !important;
  background-color: transparent !important;
  font-size: 14px !important;
  font-weight: 400 !important;
  font-style: normal !important;
  text-decoration: none !important;
}

.error-message {
  color: var(--p-red-500);
  text-align: center;
  padding: 20px;
}

.documents-section {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  padding-top: 1rem;
}

.document-card {
  padding: 1rem 1.1rem;
  border: 1px solid var(--p-grey-4);
  border-radius: 0.9rem;
  background: var(--p-bg-color-1, #fff);
  min-width: 0;
}

.document-card h5 {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 650;
  color: var(--p-text-color);
}

.document-card p {
  margin: 0.2rem 0 0;
  font-size: 0.78rem;
  color: var(--p-grey-1, #6b7280);
}

.document-icon {
  width: 48px;
  height: 48px;
}

.negotiations-container {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding-top: 1rem;
}

.negotiation-card {
  padding: 1.1rem 1.2rem;
  border: 1px solid var(--p-grey-4);
  border-left: 3px solid var(--p-primary-color);
  border-radius: 0.9rem;
  background: var(--p-bg-color-1, #fff);
}

.negotiation-title {
  margin: 0 0 0.55rem;
  font-size: 0.95rem;
  font-weight: 650;
}

.negotiation-details p {
  margin: 0.25rem 0;
  font-size: 0.84rem;
}

.status-tag {
  margin-left: 0.5rem;
}

.user-list {
  margin-top: 0.85rem;
}

.user-list-title {
  margin: 0 0 0.3rem;
  font-size: 0.8rem;
  font-weight: 650;
}

.user-item {
  position: relative;
  font-size: 0.8rem;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

:deep(.p-tablist-tab-list) {
  flex-wrap: wrap;
}

:deep(.p-tab) {
  white-space: normal;
}

:deep(.p-timeline),
:deep(.p-tabs),
:deep(.p-tabpanels) {
  max-width: 100%;
}

@media (max-width: 1024px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }

  .detail-hero {
    flex-direction: column;
    gap: 1rem;
  }

  .detail-status {
    align-items: flex-start;
  }
}

@media (max-width: 767px) {
  .service-card {
    padding: 16px;
  }

  .detail-hero {
    padding: 1rem;
    border-radius: 1rem;
  }

  .detail-title {
    font-size: 1.2rem;
  }

  .detail-meta-chip--wide {
    max-width: 100%;
  }

  .lifecycle-card {
    padding: 0.9rem 0.95rem 1rem;
  }

  .lifecycle-track {
    min-width: 38rem;
  }

  .detail-card {
    padding: 1rem;
  }

  .detail-meta-grid {
    grid-template-columns: 1fr;
  }

  .detail-skeleton {
    grid-template-columns: 1fr;
  }

  .document-card,
  .negotiation-card {
    padding: 0.9rem;
  }

  .document-card .row,
  .negotiation-card .row {
    row-gap: 0.75rem;
  }
}
</style>
