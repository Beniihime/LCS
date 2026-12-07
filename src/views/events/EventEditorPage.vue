<template>
    <main class="event-editor-page">
        <div class="content-wrapper">
            <header class="event-editor-titlebar">
                <Button
                    class="event-editor-back"
                    icon="pi pi-arrow-left"
                    outlined
                    severity="secondary"
                    rounded
                    aria-label="Назад"
                    @click="goBack"
                />

                <div class="event-editor-title-field">
                    <InputText
                        v-if="activeTab === 'general'"
                        inputId="event-title"
                        v-model.trim="form.title"
                        class="event-title-input"
                        :class="{ 'event-title-input--invalid': titleValidationError }"
                        placeholder="Название мероприятия"
                        aria-label="Название мероприятия"
                    />
                    <h1 v-else class="event-title-text">{{ form.title || 'Без названия' }}</h1>
                    <p v-if="activeTab === 'general' && titleValidationError" class="event-editor-error event-title-error">
                        {{ titleValidationError }}
                    </p>
                </div>

                <div class="event-editor-actions">
                    <Button
                        label="Отмена"
                        severity="secondary"
                        outlined
                        @click="goBack"
                    />
                    <Button
                        label="Предпросмотр"
                        icon="pi pi-eye"
                        severity="secondary"
                        outlined
                        @click="openPreview"
                    />
                    <Button
                        v-if="activeTab === 'general'"
                        label="Сохранить изменения"
                        icon="pi pi-check"
                        :loading="saving"
                        @click="save"
                    />
                </div>
            </header>

            <Tabs v-model:value="activeTab" class="event-editor-tabs">
                <TabList>
                    <Tab value="general" as="div">Основная информация</Tab>
                    <Tab value="additional" as="div">Дополнительная информация</Tab>
                    <Tab value="prices" as="div">Цены</Tab>
                    <Tab value="roles" as="div">Роли и сотрудники</Tab>
                    <Tab value="participants" as="div">Участники</Tab>
                    <Tab value="documents" as="div">Документы</Tab>
                    <Tab value="similar" as="div">Похожие мероприятия</Tab>
                </TabList>

                <TabPanels>
                    <TabPanel value="general">
                        <div class="event-editor-tab-content">
                            <section v-if="loading" class="event-editor-card event-editor-loading">
                                <ProgressSpinner style="width: 38px; height: 38px" strokeWidth="5" />
                                <span>Загружаем мероприятие…</span>
                            </section>

                            <div v-else class="event-editor-form-grid">
                                <section class="event-editor-panel event-editor-span-12">
                                    <div class="event-editor-panel-heading">
                                        <h2>Основная информация</h2>
                                    </div>

                                    <NewsMarkdownEditor
                                        v-model="form.description"
                                        :allow-media-upload="false"
                                        :rows="8"
                                        placeholder="Описание мероприятия"
                                        class="event-editor-markdown"
                                    />

                                    <div class="event-editor-row">
                                        <div class="event-editor-field">
                                            <label for="event-start">Начало</label>
                                            <DatePicker
                                                inputId="event-start"
                                                v-model="form.startDateTime"
                                                showTime
                                                hourFormat="24"
                                                placeholder="Начало"
                                                class="w-100"
                                            />
                                        </div>
                                        <div class="event-editor-field">
                                            <label for="event-end">Окончание</label>
                                            <DatePicker
                                                inputId="event-end"
                                                v-model="form.endDateTime"
                                                showTime
                                                hourFormat="24"
                                                placeholder="Окончание"
                                                class="w-100"
                                            />
                                        </div>
                                    </div>

                                    <div class="event-editor-row">
                                        <div class="event-editor-field">
                                            <label for="event-level">Уровень</label>
                                            <InputText
                                                inputId="event-level"
                                                v-model.trim="form.level"
                                                placeholder="Уровень мероприятия"
                                                class="w-100"
                                            />
                                        </div>
                                        <div v-if="canChangeStatus" class="event-editor-field">
                                            <label for="event-status">Статус</label>
                                            <Select
                                                inputId="event-status"
                                                v-model="form.statement"
                                                :options="statusFieldOptions"
                                                optionLabel="label"
                                                optionValue="value"
                                                :disabled="statusFieldOptions.length <= 1"
                                                placeholder="Статус"
                                                class="w-100"
                                            />
                                        </div>
                                    </div>

                                    <p v-if="generalValidationError" class="event-editor-error event-editor-form-error">
                                        {{ generalValidationError }}
                                    </p>
                                </section>
                            </div>
                        </div>
                    </TabPanel>

                    <TabPanel value="additional">
                        <div class="event-editor-tab-content">
                            <section v-if="loading" class="event-editor-card event-editor-loading">
                                <ProgressSpinner style="width: 38px; height: 38px" strokeWidth="5" />
                                <span>Загружаем мероприятие…</span>
                            </section>

                            <div v-else class="event-editor-form-grid">
                                <section class="event-editor-panel event-editor-span-6">
                                    <div class="event-editor-panel-heading">
                                        <h2>Обложка</h2>
                                        <span>Формат 16:9</span>
                                    </div>

                                    <FileDropzone
                                        ref="coverDropzoneRef"
                                        accept="image/*"
                                        compact
                                        icon="pi pi-image"
                                        :title="coverPreview ? 'Перетащите новую обложку' : 'Перетащите обложку мероприятия'"
                                        subtitle="или нажмите, чтобы выбрать изображение"
                                        active-subtitle="Отпустите изображение для загрузки"
                                        @select="onCoverSelected"
                                    />

                                    <div v-if="coverPreview" class="event-editor-cover-preview">
                                        <div class="event-editor-cover-preview-header">
                                            <div>
                                                <strong>Так будет выглядеть обложка</strong>
                                                <span>Изображение обрезается по центру до формата 16:9</span>
                                            </div>
                                            <div class="event-editor-cover-preview-actions">
                                                <Button
                                                    label="Заменить"
                                                    icon="pi pi-refresh"
                                                    size="small"
                                                    severity="secondary"
                                                    outlined
                                                    @click="replaceCover"
                                                />
                                                <Button
                                                    label="Удалить"
                                                    icon="pi pi-trash"
                                                    size="small"
                                                    severity="danger"
                                                    text
                                                    @click="removeCover"
                                                />
                                            </div>
                                        </div>

                                        <div class="event-editor-cover-frame">
                                            <img :src="coverPreview" alt="Предпросмотр обложки" />
                                        </div>
                                    </div>

                                    <div class="event-editor-section-actions">
                                        <Button
                                            label="Сохранить обложку"
                                            icon="pi pi-upload"
                                            size="small"
                                            :loading="savingSections.metas"
                                            @click="saveCover"
                                        />
                                    </div>
                                </section>

                                <section class="event-editor-panel event-editor-span-6">
                                    <div class="event-editor-panel-heading">
                                        <h2>Теги</h2>
                                    </div>

                                    <div class="event-editor-field">
                                        <label>Теги мероприятия</label>
                                        <EventTagPicker
                                            ref="tagPickerRef"
                                            v-model="form.tagsIds"
                                            :initial-tags="initialEvent?.tags ?? []"
                                            placeholder="Теги"
                                        />
                                    </div>

                                    <div class="event-editor-section-actions">
                                        <Button
                                            label="Сохранить теги"
                                            icon="pi pi-save"
                                            size="small"
                                            :loading="savingSections.tags"
                                            @click="saveTags"
                                        />
                                    </div>
                                </section>

                                <section class="event-editor-panel event-editor-span-6">
                                    <div class="event-editor-panel-heading">
                                        <h2>Места проведения</h2>
                                        <Button
                                            label="Добавить место"
                                            icon="pi pi-plus"
                                            size="small"
                                            severity="secondary"
                                            outlined
                                            @click="addLocation"
                                        />
                                    </div>

                                    <p v-if="!form.locations.length" class="event-editor-empty-inline">
                                        Места проведения пока не добавлены
                                    </p>
                                    <div
                                        v-for="(location, index) in form.locations"
                                        :key="index"
                                        class="event-editor-item"
                                    >
                                        <InputText v-model.trim="location.title" placeholder="Название места" class="w-100" />
                                        <InputText v-model.trim="location.address" placeholder="Адрес" class="w-100" />
                                        <DatePicker
                                            v-model="location.date"
                                            showTime
                                            hourFormat="24"
                                            placeholder="Дата и время"
                                            class="w-100"
                                        />
                                        <Button
                                            icon="pi pi-trash"
                                            severity="danger"
                                            text
                                            rounded
                                            aria-label="Удалить место"
                                            @click="removeLocation(index)"
                                        />
                                    </div>

                                    <div class="event-editor-section-actions">
                                        <Button
                                            label="Сохранить места"
                                            icon="pi pi-save"
                                            size="small"
                                            :loading="savingSections.locations"
                                            @click="saveLocations"
                                        />
                                    </div>
                                </section>

                                <section class="event-editor-panel event-editor-span-6">
                                    <div class="event-editor-panel-heading">
                                        <h2>Ссылки</h2>
                                        <Button
                                            label="Добавить ссылку"
                                            icon="pi pi-plus"
                                            size="small"
                                            severity="secondary"
                                            outlined
                                            @click="addLink"
                                        />
                                    </div>

                                    <p v-if="!form.links.length" class="event-editor-empty-inline">
                                        Ссылки пока не добавлены
                                    </p>
                                    <div
                                        v-for="(link, index) in form.links"
                                        :key="index"
                                        class="event-editor-item event-editor-item--links"
                                    >
                                        <InputText v-model.trim="link.title" placeholder="Название" class="w-100" />
                                        <InputText v-model.trim="link.address" placeholder="https://..." class="w-100" />
                                        <Button
                                            icon="pi pi-trash"
                                            severity="danger"
                                            text
                                            rounded
                                            aria-label="Удалить ссылку"
                                            @click="removeLink(index)"
                                        />
                                    </div>

                                    <div class="event-editor-section-actions">
                                        <Button
                                            label="Сохранить ссылки"
                                            icon="pi pi-save"
                                            size="small"
                                            :loading="savingSections.links"
                                            @click="saveLinks"
                                        />
                                    </div>
                                </section>
                            </div>
                        </div>
                    </TabPanel>

                    <TabPanel value="prices">
                        <div class="event-editor-tab-content">
                            <section class="event-editor-panel">
                                <div class="event-editor-panel-heading">
                                    <h2>Категории цен</h2>
                                    <Button
                                        label="Добавить категорию"
                                        icon="pi pi-plus"
                                        size="small"
                                        severity="secondary"
                                        outlined
                                        @click="addPriceCategory"
                                    />
                                </div>

                                <p class="event-editor-hint">Стоимость «0» отображается как «Бесплатно».</p>

                                <p v-if="!form.priceCategories.length" class="event-editor-empty-inline">
                                    Категории цен пока не добавлены
                                </p>
                                <div
                                    v-for="(category, index) in form.priceCategories"
                                    :key="category.key"
                                    class="event-editor-price-category"
                                >
                                    <div class="event-editor-panel-heading">
                                        <h3>Категория {{ index + 1 }}</h3>
                                        <Button
                                            label="Удалить категорию"
                                            icon="pi pi-trash"
                                            size="small"
                                            severity="danger"
                                            text
                                            @click="removePriceCategory(index)"
                                        />
                                    </div>

                                    <div class="event-editor-field">
                                        <label :for="`event-price-category-${index}`">Название категории</label>
                                        <InputText
                                            :inputId="`event-price-category-${index}`"
                                            v-model.trim="category.title"
                                            placeholder="Например, Студенты"
                                            class="w-100"
                                        />
                                    </div>

                                    <div class="event-editor-price-list">
                                        <div
                                            v-for="(price, priceIndex) in category.prices"
                                            :key="price.key"
                                            class="event-editor-price-row"
                                        >
                                            <div class="event-editor-field">
                                                <label :for="`event-price-value-${index}-${priceIndex}`">Стоимость</label>
                                                <InputNumber
                                                    :inputId="`event-price-value-${index}-${priceIndex}`"
                                                    v-model="price.value"
                                                    :min="0"
                                                    :maxFractionDigits="2"
                                                    placeholder="0"
                                                    class="w-100"
                                                />
                                            </div>
                                            <div class="event-editor-field">
                                                <label :for="`event-price-description-${index}-${priceIndex}`">Описание</label>
                                                <InputText
                                                    :inputId="`event-price-description-${index}-${priceIndex}`"
                                                    v-model.trim="price.description"
                                                    placeholder="Например, до 18 лет"
                                                    class="w-100"
                                                />
                                            </div>
                                            <Button
                                                icon="pi pi-trash"
                                                severity="danger"
                                                text
                                                rounded
                                                aria-label="Удалить цену"
                                                @click="removePrice(category, priceIndex)"
                                            />
                                        </div>

                                        <Button
                                            label="Добавить цену"
                                            icon="pi pi-plus"
                                            size="small"
                                            severity="secondary"
                                            outlined
                                            class="event-editor-add-price"
                                            @click="addPrice(category)"
                                        />
                                    </div>
                                </div>

                                <p v-if="priceValidationError" class="event-editor-error event-editor-form-error">
                                    {{ priceValidationError }}
                                </p>

                                <div class="event-editor-section-actions">
                                    <Button
                                        label="Сохранить цены"
                                        icon="pi pi-save"
                                        size="small"
                                        :loading="savingSections.prices"
                                        @click="savePrices"
                                    />
                                </div>
                            </section>
                        </div>
                    </TabPanel>

                    <TabPanel value="roles">
                        <div class="event-editor-tab-content">
                            <EventRolesTab
                                v-model="form.roles"
                                :points-loading-ids="savingPointsIds"
                                @accrue="onAccrueStaffPoints"
                                @withdraw="onWithdrawStaffPoints"
                            />

                            <div class="event-editor-section-actions">
                                <Button
                                    label="Сохранить роли"
                                    icon="pi pi-save"
                                    size="small"
                                    :loading="savingSections.roles"
                                    @click="saveRoles"
                                />
                            </div>
                        </div>
                    </TabPanel>

                    <TabPanel value="participants">
                        <div class="event-editor-tab-content">
                            <section class="event-editor-panel">
                                <div class="event-editor-panel-heading">
                                    <h2>Настройка контроля посещения</h2>
                                </div>

                                <div class="event-editor-field-stack">
                                    <label class="event-editor-switch">
                                        <ToggleSwitch v-model="form.manualCheckInIsActive" />
                                        <span>Ручная проверка посещения</span>
                                    </label>
                                    <label class="event-editor-switch">
                                        <ToggleSwitch v-model="form.qrCheckInIsActive" />
                                        <span>QR-отметка посещения</span>
                                    </label>
                                </div>

                                <div v-if="form.qrCheckInIsActive" class="event-editor-qr-settings">
                                    <div class="event-editor-panel-heading">
                                        <h3>QR-коды</h3>
                                        <Button
                                            label="Добавить QR-код"
                                            icon="pi pi-plus"
                                            size="small"
                                            severity="secondary"
                                            outlined
                                            @click="openQrCreate"
                                        />
                                    </div>

                                    <p v-if="!form.qrsSettings.length" class="event-editor-empty-inline">
                                        QR-коды пока не добавлены
                                    </p>

                                    <div v-else class="event-editor-qr-list">
                                        <article
                                            v-for="(settings, index) in form.qrsSettings"
                                            :key="settings.key ?? index"
                                            class="event-editor-qr-card"
                                        >
                                            <QrCodeImage
                                                class="event-editor-qr-thumb"
                                                :value="buildEventCheckInUrl(route.params.eventId, settings.code)"
                                                :form="settings.form"
                                                :color="settings.color"
                                                :background-color="settings.backgroundColor"
                                                :size="72"
                                            />
                                            <div class="event-editor-qr-meta">
                                                <strong>{{ settings.code || 'Без кода' }}</strong>
                                                <span>{{ qrFormLabel(settings.form) }}</span>
                                            </div>
                                            <div class="event-editor-qr-actions">
                                                <Button
                                                    icon="pi pi-eye"
                                                    text
                                                    rounded
                                                    severity="secondary"
                                                    aria-label="Просмотр QR"
                                                    @click="openQrView(index)"
                                                />
                                                <Button
                                                    icon="pi pi-pencil"
                                                    text
                                                    rounded
                                                    severity="secondary"
                                                    aria-label="Изменить QR"
                                                    @click="openQrEdit(index)"
                                                />
                                                <Button
                                                    icon="pi pi-trash"
                                                    text
                                                    rounded
                                                    severity="danger"
                                                    aria-label="Удалить QR"
                                                    @click="removeQrSetting(index)"
                                                />
                                            </div>
                                        </article>
                                    </div>
                                </div>

                                <div class="event-editor-section-actions">
                                    <Button
                                        label="Сохранить настройки контроля"
                                        icon="pi pi-save"
                                        size="small"
                                        :loading="savingSections.accessControl"
                                        @click="saveAccessControl"
                                    />
                                </div>
                            </section>

                            <section class="event-editor-panel">
                                <div class="event-editor-panel-heading">
                                    <h2>Категории участников</h2>
                                    <Button
                                        label="Добавить категорию"
                                        icon="pi pi-plus"
                                        size="small"
                                        severity="secondary"
                                        outlined
                                        @click="addParticipantCategory"
                                    />
                                </div>

                                <p v-if="!form.participantCategories.length" class="event-editor-empty-inline">
                                    Категории участников пока не добавлены
                                </p>
                                <div
                                    v-for="(category, index) in form.participantCategories"
                                    :key="index"
                                    class="event-editor-category"
                                >
                                    <div class="event-editor-field">
                                        <label :for="`event-category-${index}`">Название категории</label>
                                        <InputText
                                            :inputId="`event-category-${index}`"
                                            v-model.trim="category.title"
                                            placeholder="Название категории"
                                            class="w-100"
                                        />
                                    </div>
                                    <div class="event-editor-row">
                                        <div class="event-editor-field">
                                            <label :for="`event-category-start-${index}`">Начало регистрации</label>
                                            <DatePicker
                                                :inputId="`event-category-start-${index}`"
                                                v-model="category.startRegistrationTime"
                                                showTime
                                                hourFormat="24"
                                                placeholder="Начало регистрации"
                                                class="w-100"
                                            />
                                        </div>
                                        <div class="event-editor-field">
                                            <label :for="`event-category-end-${index}`">Окончание регистрации</label>
                                            <DatePicker
                                                :inputId="`event-category-end-${index}`"
                                                v-model="category.endRegistrationTime"
                                                showTime
                                                hourFormat="24"
                                                placeholder="Окончание регистрации"
                                                class="w-100"
                                            />
                                        </div>
                                    </div>
                                    <div class="event-editor-row">
                                        <div class="event-editor-field">
                                            <label :for="`event-category-max-${index}`">Максимум участников</label>
                                            <InputNumber
                                                :inputId="`event-category-max-${index}`"
                                                v-model="category.maxParticipants"
                                                :min="1"
                                                placeholder="Максимум участников"
                                                class="w-100"
                                            />
                                        </div>
                                        <label class="event-editor-switch">
                                            <Checkbox v-model="category.lockingWhenMax" binary />
                                            <span>Закрывать при заполнении</span>
                                        </label>
                                    </div>
                                    <div class="event-editor-row">
                                        <div class="event-editor-field">
                                            <label :for="`event-category-rating-${index}`">Тип системы начисления</label>
                                            <Select
                                                :inputId="`event-category-rating-${index}`"
                                                v-model="category.ratingSystem"
                                                :options="ratingOptions"
                                                optionLabel="label"
                                                optionValue="value"
                                                class="w-100"
                                            />
                                        </div>
                                        <div v-if="category.ratingSystem === 'Brs'" class="event-editor-field">
                                            <label>Категория БРС</label>
                                            <EventBrsCategoryPicker v-model="category.defaultRatingCategory" />
                                        </div>
                                        <div v-if="category.ratingSystem === 'Brs'" class="event-editor-field">
                                            <label :for="`event-category-comment-${index}`">Комментарий для начисления</label>
                                            <InputText
                                                :inputId="`event-category-comment-${index}`"
                                                v-model.trim="category.defaultCommentForRating"
                                                placeholder="Обязателен для начисления баллов"
                                                class="w-100"
                                            />
                                        </div>
                                    </div>
                                    <Button
                                        label="Удалить категорию"
                                        icon="pi pi-trash"
                                        severity="danger"
                                        text
                                        size="small"
                                        class="event-editor-remove"
                                        @click="removeParticipantCategory(index)"
                                    />
                                </div>

                                <div class="event-editor-section-actions">
                                    <Button
                                        label="Сохранить категории участников"
                                        icon="pi pi-save"
                                        size="small"
                                        :loading="savingSections.participants"
                                        @click="saveParticipantCategories"
                                    />
                                </div>
                            </section>
                        </div>
                    </TabPanel>

                    <TabPanel value="documents">
                        <div class="event-editor-tab-content">
                            <section class="event-editor-panel">
                                <div class="event-editor-panel-heading">
                                    <h2>Документы</h2>
                                    <span>До 20 МБ на файл</span>
                                </div>

                                <FileDropzone
                                    multiple
                                    icon="pi pi-file"
                                    title="Перетащите документы"
                                    subtitle="или нажмите, чтобы выбрать файлы"
                                    active-subtitle="Отпустите файлы для загрузки"
                                    @select="onDocumentsSelected"
                                />

                                <p v-if="!documentMetas.length" class="event-editor-empty-inline">
                                    Документы пока не добавлены
                                </p>
                                <div v-else class="event-editor-doc-list">
                                    <div
                                        v-for="meta in documentMetas"
                                        :key="meta.id ?? meta.title"
                                        class="event-editor-doc-item"
                                    >
                                        <i class="pi pi-file event-editor-doc-icon" aria-hidden="true"></i>
                                        <span class="event-editor-doc-title" :title="meta.title">{{ meta.title }}</span>
                                        <div class="event-editor-doc-actions">
                                            <Button
                                                icon="pi pi-download"
                                                text
                                                rounded
                                                severity="secondary"
                                                aria-label="Скачать документ"
                                                @click="downloadDocument(meta)"
                                            />
                                            <Button
                                                icon="pi pi-trash"
                                                text
                                                rounded
                                                severity="danger"
                                                aria-label="Удалить документ"
                                                @click="removeDocument(meta)"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div class="event-editor-section-actions">
                                    <Button
                                        label="Сохранить документы"
                                        icon="pi pi-save"
                                        size="small"
                                        :loading="savingSections.documents"
                                        @click="saveDocuments"
                                    />
                                </div>
                            </section>
                        </div>
                    </TabPanel>

                    <TabPanel value="similar">
                        <div class="event-editor-tab-content">
                            <section class="event-editor-panel">
                                <div class="event-editor-panel-heading">
                                    <h2>Поиск мероприятий</h2>
                                </div>

                                <div class="event-editor-row">
                                    <div class="event-editor-field">
                                        <label for="similar-search-title">Название</label>
                                        <InputText
                                            inputId="similar-search-title"
                                            v-model="similarQuery"
                                            placeholder="Поиск по названию"
                                            class="w-100"
                                        />
                                    </div>
                                    <div class="event-editor-field">
                                        <label>Теги</label>
                                        <EventTagPicker v-model="similarTagsIds" placeholder="Теги" />
                                    </div>
                                </div>

                                <p v-if="similarLoading" class="event-editor-empty-inline">Поиск…</p>
                                <p v-else-if="!similarResults.length" class="event-editor-empty-inline">
                                    Ничего не найдено
                                </p>
                                <div v-else class="event-editor-similar-grid">
                                    <EventCard
                                        v-for="item in similarResults"
                                        :key="item.id"
                                        :event="item"
                                        editable
                                        :selected="isSimilarSelected(item.id)"
                                        @edit="toggleSimilar(item)"
                                        @preview="openSimilarPreview(item)"
                                    />
                                </div>
                            </section>

                            <section class="event-editor-panel">
                                <div class="event-editor-panel-heading">
                                    <h2>Выбранные похожие</h2>
                                    <span>{{ selectedSimilarEvents.length }}</span>
                                </div>

                                <p v-if="!selectedSimilarEvents.length" class="event-editor-empty-inline">
                                    Похожие мероприятия не выбраны
                                </p>
                                <div v-else class="event-editor-similar-chips">
                                    <span
                                        v-for="item in selectedSimilarEvents"
                                        :key="item.id"
                                        class="event-editor-similar-chip"
                                    >
                                        <span class="event-editor-similar-chip-label">{{ item.title }}</span>
                                        <button
                                            type="button"
                                            class="event-editor-similar-chip-remove"
                                            aria-label="Убрать"
                                            @click="removeSimilar(item.id)"
                                        >
                                            <i class="pi pi-times" aria-hidden="true"></i>
                                        </button>
                                    </span>
                                </div>

                                <div class="event-editor-section-actions">
                                    <Button
                                        label="Сохранить похожие"
                                        icon="pi pi-save"
                                        size="small"
                                        :loading="savingSections.similar"
                                        @click="saveSimilarEvents"
                                    />
                                </div>
                            </section>
                        </div>
                    </TabPanel>
                </TabPanels>
            </Tabs>
        </div>

        <EventDetailDialog
            v-model:visible="isPreviewVisible"
            :event="previewEvent"
        />

        <EventQrDialog
            v-model:visible="isQrDialogVisible"
            :mode="qrDialogMode"
            :settings="qrDialogSettings"
            :event-id="route.params.eventId"
            @save="onQrDialogSave"
        />
    </main>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Button from 'primevue/button';
import Checkbox from 'primevue/checkbox';
import DatePicker from 'primevue/datepicker';
import InputNumber from 'primevue/inputnumber';
import InputText from 'primevue/inputtext';
import ProgressSpinner from 'primevue/progressspinner';
import Select from 'primevue/select';
import Tab from 'primevue/tab';
import TabList from 'primevue/tablist';
import TabPanel from 'primevue/tabpanel';
import TabPanels from 'primevue/tabpanels';
import Tabs from 'primevue/tabs';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';

import {
    accrueStaffPoints,
    addEventLink,
    addEventLocation,
    addEventMeta,
    addEventParticipantCategory,
    addEventPrice,
    addEventPriceCategory,
    addEventQrSetting,
    addEventRole,
    addEventRoleStaff,
    addEventSimilarEvent,
    addEventTag,
    deleteEventLink,
    deleteEventLocation,
    deleteEventMeta,
    deleteEventParticipantCategory,
    deleteEventPrice,
    deleteEventPriceCategory,
    deleteEventQrSetting,
    deleteEventRole,
    deleteEventRoleStaff,
    getEventAdmin,
    getEventManage,
    getEventMetaFile,
    getOpenEvents,
    removeEventSimilarEvents,
    removeEventTag,
    updateEvent,
    updateEventLink,
    updateEventLocation,
    updateEventMeta,
    updateEventParticipantCategory,
    updateEventPrice,
    updateEventPriceCategory,
    updateEventQrSetting,
    updateEventRole,
    updateEventRoleStaff,
    withdrawStaffPoints,
} from '@/api/events.js';
import { getBrsCategory } from '@/api/brs.js';
import EventBrsCategoryPicker from '@/components/Events/EventBrsCategoryPicker.vue';
import EventCard from '@/components/Events/EventCard.vue';
import EventDetailDialog from '@/components/Events/EventDetailDialog.vue';
import EventQrDialog from '@/components/Events/EventQrDialog.vue';
import EventRolesTab from '@/components/Events/EventRolesTab.vue';
import QrCodeImage from '@/components/Events/QrCodeImage.vue';
import EventTagPicker from '@/components/Events/EventTagPicker.vue';
import NewsMarkdownEditor from '@/components/News/NewsMarkdownEditor.vue';
import FileDropzone from '@/components/Utils/FileDropzone.vue';
import { usePermissionStore } from '@/stores/permissions.js';
import { getCurrentUser } from '@/utils/currentUser.js';
import { getCoverUrlFromMetas, isCoverMeta, normalizeEvent, normalizeEvents } from '@/utils/eventModel.js';
import { buildEventCheckInUrl } from '@/utils/events.js';
import { canChangeEventStatus, canManageEventStatus } from '@/utils/eventPermissions.js';
import { getAllowedStatusOptions } from '@/utils/eventStatus.js';

const route = useRoute();
const router = useRouter();
const toast = useToast();
const confirm = useConfirm();
const permissionStore = usePermissionStore();

const PRICE_VALIDATION_MESSAGES = [
    'Укажите название категории цен',
    'Укажите стоимость для каждой цены',
    'Стоимость не может быть отрицательной',
];

const ratingOptions = [
    { label: 'Не начислять', value: '' },
    { label: 'БРС', value: 'Brs' },
];

const activeTab = ref('general');
const saving = ref(false);
const savingPointsIds = ref([]);
const savingSections = reactive({
    metas: false,
    tags: false,
    locations: false,
    links: false,
    prices: false,
    participants: false,
    roles: false,
    accessControl: false,
    documents: false,
    similar: false,
});
const loading = ref(false);
const validationError = ref('');
const coverPreview = ref('');
const coverDropzoneRef = ref(null);
const tagPickerRef = ref(null);
const removedCoverMetaIds = ref([]);
const removedLocationIds = ref([]);
const removedLinkIds = ref([]);
const removedPriceCategoryIds = ref([]);
const removedPriceIds = ref([]);
const removedParticipantCategoryIds = ref([]);
const initialEvent = ref(null);
const previewEvent = ref(null);
const isPreviewVisible = ref(false);
const isQrDialogVisible = ref(false);
const qrDialogMode = ref('edit');
const qrDialogIndex = ref(null);
const qrDialogSettings = ref(null);
const initialDocuments = ref([]);
const initialSimilarIds = ref([]);
const similarEventsById = ref({});
const similarQuery = ref('');
const similarTagsIds = ref([]);
const similarResults = ref([]);
const similarLoading = ref(false);
const similarSearched = ref(false);
let similarSearchTimer = null;
const MAX_DOCUMENT_SIZE = 20 * 1024 * 1024;
const currentUserId = ref(null);
const form = reactive(emptyForm());

const isEditing = computed(() => Boolean(route.params.eventId));
const isEventAdmin = computed(() => canChangeEventStatus(permissionStore));
const isEventManager = computed(() => canManageEventStatus(permissionStore));
const canChangeStatus = computed(() => isEventAdmin.value || isEventManager.value);
const statusFieldOptions = computed(() => getAllowedStatusOptions(form.statement, {
    isAdmin: isEventAdmin.value,
}));
const titleValidationError = computed(() => (
    validationError.value === 'Укажите название мероприятия' ? validationError.value : ''
));
const priceValidationError = computed(() => (
    PRICE_VALIDATION_MESSAGES.includes(validationError.value) ? validationError.value : ''
));
const generalValidationError = computed(() => (
    validationError.value && !titleValidationError.value && !priceValidationError.value
        ? validationError.value
        : ''
));

const returnTo = computed(() => {
    const value = route.query.returnTo;
    if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) {
        return route.query.mode === 'management' ? '/services/events?mode=management' : '/services/events';
    }

    return value;
});

const toBase64FromDataUrl = (dataUrl) => {
    const value = String(dataUrl || '');
    const separatorIndex = value.indexOf(',');

    return separatorIndex >= 0 ? value.slice(separatorIndex + 1) : '';
};

const pickFirst = (source, keys) => {
    if (!source || typeof source !== 'object') return '';

    for (const key of keys) {
        const value = source[key];
        if (value !== null && value !== undefined && value !== '') return value;
    }

    return '';
};

const toNumber = (value) => {
    if (value === null || value === undefined || value === '') return null;
    const normalized = typeof value === 'string' ? value.replace(',', '.') : value;
    const numeric = Number(normalized);
    return Number.isFinite(numeric) ? numeric : null;
};

let priceEditorKeySeed = 0;
const nextPriceEditorKey = () => `price-${++priceEditorKeySeed}`;

const readImageAsDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Не удалось прочитать изображение.'));
    reader.readAsDataURL(file);
});

function emptyForm() {
    return {
        title: '',
        description: '',
        level: '',
        statement: 'Draft',
        startDateTime: null,
        endDateTime: null,
        qrCheckInIsActive: false,
        manualCheckInIsActive: false,
        qrsSettings: [],
        tagsIds: [],
        locations: [],
        links: [],
        participantCategories: [],
        priceCategories: [],
        metas: [],
        roles: [],
        similarIds: [],
    };
}

const toDate = (value) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

const toIso = (value) => (value instanceof Date ? value.toISOString() : null);

const isDocumentMeta = (meta) => {
    const purpose = meta?.filePurpose ?? meta?.FilePurpose;
    return purpose === 'Document' || Number(purpose) === 2;
};

const documentMetas = computed(() => form.metas.filter(isDocumentMeta));

const selectedSimilarEvents = computed(() => form.similarIds
    .map((id) => similarEventsById.value[id])
    .filter(Boolean));

const base64ToBlob = (base64) => {
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);

    for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
    }

    return new Blob([bytes], { type: 'application/octet-stream' });
};

const triggerDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = filename || 'document';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
};

const mapQrSettings = (list = []) => (Array.isArray(list) ? list : []).map((settings, index) => ({
    ...(settings.id ? { id: settings.id } : {}),
    key: `qr-${settings.id ?? index}-${Math.random().toString(16).slice(2)}`,
    code: settings.code ?? settings.Code ?? '',
    form: settings.form ?? settings.Form ?? '',
    color: settings.color ?? settings.Color ?? '',
    backgroundColor: settings.backgroundColor ?? settings.BackgroundColor ?? '',
}));

const getErrorMessage = (error) => (
    error?.response?.data?.detail
    || error?.response?.data?.title
    || error?.message
    || 'Неизвестная ошибка'
);

const diffById = (initial = [], current = []) => {
    const currentIds = new Set((current ?? []).filter((item) => item?.id).map((item) => item.id));

    return {
        updated: (current ?? []).filter((item) => item?.id),
        created: (current ?? []).filter((item) => !item?.id),
        removed: (initial ?? []).filter((item) => item?.id && !currentIds.has(item.id)),
    };
};

const runSection = async (key, action, successMessage) => {
    if (savingSections[key]) return;

    savingSections[key] = true;
    try {
        await action();
        toast.add({ severity: 'success', summary: successMessage, life: 2000 });
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getErrorMessage(error),
            life: 4000,
        });
    } finally {
        savingSections[key] = false;
    }
};

const mapStaffFromEvent = (staff) => {
    const userId = staff?.userId ?? staff?.UserId ?? staff?.user?.id ?? null;
    const user = staff?.user ?? staff?.User ?? null;
    const userFullName = user
        ? [user.lastName, user.firstName, user.middleName].filter(Boolean).join(' ')
        : '';

    return {
        ...(staff?.id ? { id: staff.id } : {}),
        key: `staff-${staff?.id ?? Date.now()}-${Math.random().toString(16).slice(2)}`,
        mode: userId ? 'system' : 'external',
        userId: userId ?? null,
        userFullName,
        externalPerson: userId
            ? null
            : {
                surname: staff?.externalPerson?.surname ?? staff?.externalPerson?.Surname ?? '',
                name: staff?.externalPerson?.name ?? staff?.externalPerson?.Name ?? '',
                patronymic: staff?.externalPerson?.patronymic ?? staff?.externalPerson?.Patronymic ?? '',
            },
        position: staff?.position ?? staff?.Position ?? '',
        contacts: staff?.contacts ?? staff?.Contacts ?? '',
        isManualCheckInManager: Boolean(staff?.isManualCheckInManager ?? staff?.IsManualCheckInManager),
        isPaid: Boolean(staff?.isPaid ?? staff?.IsPaid),
    };
};

const mapRolesFromEvent = (roles) => (Array.isArray(roles) ? roles : []).map((role) => {
    const ratingSystem = String(role?.ratingSystem ?? role?.RatingSystem ?? '').toLowerCase() === 'brs'
        ? 'Brs'
        : '';
    const categoryId = role?.defaultRatingCategoryId ?? role?.DefaultRatingCategoryId ?? null;

    return {
        ...(role?.id ? { id: role.id } : {}),
        key: `role-${role?.id ?? Date.now()}-${Math.random().toString(16).slice(2)}`,
        title: role?.title ?? role?.Title ?? '',
        ratingSystem,
        defaultRatingCategory: categoryId ? { id: categoryId, name: '' } : null,
        defaultCommentForRating: role?.defaultCommentForRating ?? role?.DefaultCommentForRating ?? '',
        staff: (role?.staff ?? role?.Staff ?? []).map(mapStaffFromEvent),
    };
});

const applyEvent = (event) => {
    Object.assign(form, emptyForm());
    coverPreview.value = '';
    removedCoverMetaIds.value = [];
    removedLocationIds.value = [];
    removedLinkIds.value = [];
    removedPriceCategoryIds.value = [];
    removedPriceIds.value = [];
    removedParticipantCategoryIds.value = [];
    if (!event) return;

    form.title = event.title ?? '';
    form.description = event.description ?? '';
    form.level = event.level ?? '';
    form.statement = event.statement ?? 'Draft';
    form.startDateTime = event.start ?? toDate(event.startDateTime);
    form.endDateTime = event.end ?? toDate(event.endDateTime);
    form.qrCheckInIsActive = Boolean(event.qrCheckInIsActive);
    form.manualCheckInIsActive = Boolean(event.manualCheckInIsActive);
    form.qrsSettings = mapQrSettings(event.qrsSettings ?? event.QrsSettings ?? []);
    form.tagsIds = (event.tags ?? []).map((tag) => tag.id);
    form.locations = (event.locations ?? []).map((location) => ({
        ...(location.id ? { id: location.id } : {}),
        title: location.title ?? '',
        address: location.address ?? '',
        date: toDate(location.date),
    }));
    form.links = (event.links ?? []).map((link) => ({
        ...(link.id ? { id: link.id } : {}),
        title: link.title ?? '',
        address: link.address ?? '',
    }));
    form.participantCategories = (event.participantCategories ?? []).map((category) => {
        const ratingSystem = String(category.ratingSystem ?? category.RatingSystem ?? '').toLowerCase() === 'brs'
            ? 'Brs'
            : '';
        const categoryId = category.defaultRatingCategoryId ?? category.DefaultRatingCategoryId ?? null;

        return {
            ...(category.id ? { id: category.id } : {}),
            title: category.title ?? '',
            startRegistrationTime: toDate(category.startRegistrationTime),
            endRegistrationTime: toDate(category.endRegistrationTime),
            maxParticipants: category.maxParticipants ?? null,
            lockingWhenMax: Boolean(category.lockingWhenMax),
            ratingSystem,
            defaultRatingCategory: categoryId ? { id: categoryId, name: '' } : null,
            defaultCommentForRating: category.defaultCommentForRating ?? category.DefaultCommentForRating ?? '',
        };
    });

    const rawPriceCategories = event.priceCategories ?? event.PriceCategories ?? [];
    form.priceCategories = (Array.isArray(rawPriceCategories) ? rawPriceCategories : []).map((category) => {
        const rawPrices = category?.prices ?? category?.Prices ?? [];
        return {
            ...(category?.id ? { id: category.id } : {}),
            key: nextPriceEditorKey(),
            title: String(pickFirst(category, ['title', 'Title']) ?? ''),
            prices: (Array.isArray(rawPrices) ? rawPrices : []).map((price) => ({
                ...(price?.id ? { id: price.id } : {}),
                key: nextPriceEditorKey(),
                value: toNumber(pickFirst(price, ['value', 'Value'])),
                description: String(pickFirst(price, ['description', 'Description']) ?? ''),
            })),
        };
    });

    const rawMetas = event.metas ?? event.meta ?? [];
    form.metas = Array.isArray(rawMetas)
        ? rawMetas.map((meta) => ({
            ...(meta.id ? { id: meta.id } : {}),
            title: meta.title ?? meta.Title ?? '',
            filePurpose: meta.filePurpose ?? meta.FilePurpose ?? 'Document',
        }))
        : [];

    initialDocuments.value = form.metas
        .filter((meta) => isDocumentMeta(meta) && meta.id)
        .map((meta) => ({ id: meta.id, title: meta.title }));

    const similarEvents = Array.isArray(event.similarEvents) ? event.similarEvents : [];
    similarEventsById.value = Object.fromEntries(
        similarEvents
            .filter((item) => item?.id)
            .map((item) => [item.id, normalizeEvent(item)]),
    );
    form.similarIds = similarEvents.map((item) => item.id).filter(Boolean);
    initialSimilarIds.value = [...form.similarIds];
    similarQuery.value = '';
    similarTagsIds.value = [];
    similarResults.value = [];
    similarSearched.value = false;

    form.roles = mapRolesFromEvent(event.roles);
    coverPreview.value = event.cover || getCoverUrlFromMetas(rawMetas);
};

const resolveRoleCategoryNames = async (roles) => {
    const ids = [...new Set(
        (roles ?? [])
            .map((role) => role.defaultRatingCategory?.id)
            .filter(Boolean),
    )];

    await Promise.all(ids.map(async (id) => {
        try {
            const response = await getBrsCategory(id);
            const name = response.data?.name ?? response.data?.Name ?? '';
            (roles ?? []).forEach((role) => {
                if (role.defaultRatingCategory?.id === id) {
                    role.defaultRatingCategory = { id, name };
                }
            });
        } catch {
            // ignore: name is optional for display
        }
    }));
};

const loadEvent = async () => {
    if (!isEditing.value) return;

    loading.value = true;
    try {
        const me = await getCurrentUser();
        currentUserId.value = me?.id ?? null;

        const response = isEventAdmin.value
            ? await getEventAdmin(route.params.eventId)
            : await getEventManage(route.params.eventId);
        const event = normalizeEvent(response?.data?.event ?? response?.data ?? {});

        const ownerId = event.owner?.id ?? null;
        if (!isEventAdmin.value && ownerId && currentUserId.value && ownerId !== currentUserId.value) {
            toast.add({
                severity: 'error',
                summary: 'Нет прав',
                detail: 'Вы не являетесь владельцем мероприятия',
                life: 3500,
            });
            await router.push(returnTo.value);
            return;
        }

        initialEvent.value = event;
        applyEvent(event);
        await resolveRoleCategoryNames(form.roles);
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getErrorMessage(error),
            life: 3500,
        });
        await router.push(returnTo.value);
    } finally {
        loading.value = false;
    }
};

const goBack = () => {
    router.push(returnTo.value);
};

const replaceCover = () => {
    coverDropzoneRef.value?.openFileDialog();
};

const onCoverSelected = async (files = []) => {
    const [file] = files;
    if (!file) return;

    if (!String(file.type || '').startsWith('image/')) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: 'Для обложки нужно изображение',
            life: 3000,
        });
        return;
    }

    try {
        const dataUrl = await readImageAsDataUrl(file);
        if (!dataUrl.startsWith('data:image/')) throw new Error('Invalid image data');

        const data = toBase64FromDataUrl(dataUrl);
        if (!data) throw new Error('Invalid image data');

        const existingCover = form.metas.find(isCoverMeta);
        const coverMeta = {
            ...(existingCover?.id ? { id: existingCover.id } : {}),
            title: file.name || 'cover',
            data,
            filePurpose: 'Label',
        };

        if (existingCover) {
            form.metas.splice(form.metas.indexOf(existingCover), 1, coverMeta);
        } else {
            form.metas.push(coverMeta);
        }

        coverPreview.value = getCoverUrlFromMetas(form.metas);
    } catch {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: 'Не удалось загрузить обложку',
            life: 3000,
        });
    }
};

const removeCover = () => {
    const coverIndexes = form.metas
        .map((meta, index) => (isCoverMeta(meta) ? index : -1))
        .filter((index) => index >= 0)
        .sort((left, right) => right - left);

    coverIndexes.forEach((index) => {
        const [meta] = form.metas.splice(index, 1);
        if (isEditing.value && meta?.id) {
            removedCoverMetaIds.value = [...new Set([...removedCoverMetaIds.value, meta.id])];
        }
    });

    coverPreview.value = '';
};

const addLocation = () => {
    form.locations.push({ title: '', address: '', date: null });
};

const removeLocation = (index) => {
    const [removed] = form.locations.splice(index, 1);
    if (removed?.id) removedLocationIds.value = [...new Set([...removedLocationIds.value, removed.id])];
};

const addLink = () => {
    form.links.push({ title: '', address: '' });
};

const removeLink = (index) => {
    const [removed] = form.links.splice(index, 1);
    if (removed?.id) removedLinkIds.value = [...new Set([...removedLinkIds.value, removed.id])];
};

const addParticipantCategory = () => {
    form.participantCategories.push({
        title: '',
        startRegistrationTime: new Date(),
        endRegistrationTime: null,
        maxParticipants: null,
        lockingWhenMax: false,
        ratingSystem: '',
        defaultRatingCategory: null,
        defaultCommentForRating: '',
    });
};

const removeParticipantCategory = (index) => {
    const [removed] = form.participantCategories.splice(index, 1);
    if (removed?.id) {
        removedParticipantCategoryIds.value = [...new Set([...removedParticipantCategoryIds.value, removed.id])];
    }
};

const qrFormOptions = [
    { label: 'Квадрат', value: 'square' },
    { label: 'Скругления', value: 'rounded' },
    { label: 'Точки', value: 'dots' },
];

const qrFormLabel = (value) => (
    qrFormOptions.find((option) => option.value === value)?.label ?? 'Квадрат'
);

const openQrCreate = () => {
    qrDialogMode.value = 'edit';
    qrDialogIndex.value = null;
    qrDialogSettings.value = {
        key: `qr-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        code: '',
        form: 'square',
        color: '#111827',
        backgroundColor: '#ffffff',
    };
    isQrDialogVisible.value = true;
};

const openQrEdit = (index) => {
    const settings = form.qrsSettings[index];
    if (!settings) return;

    qrDialogMode.value = 'edit';
    qrDialogIndex.value = index;
    qrDialogSettings.value = { ...settings };
    isQrDialogVisible.value = true;
};

const openQrView = (index) => {
    const settings = form.qrsSettings[index];
    if (!settings) return;

    qrDialogMode.value = 'view';
    qrDialogIndex.value = index;
    qrDialogSettings.value = { ...settings };
    isQrDialogVisible.value = true;
};

const onQrDialogSave = (settings) => {
    const index = qrDialogIndex.value;

    if (index === null || index === undefined) {
        form.qrsSettings.push({
            ...settings,
            key: settings.key ?? `qr-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        });
        return;
    }

    const existing = form.qrsSettings[index] ?? {};
    form.qrsSettings[index] = { ...existing, ...settings };
};

const removeQrSetting = (index) => {
    form.qrsSettings.splice(index, 1);
};

const addPriceCategory = () => {
    form.priceCategories.push({
        key: nextPriceEditorKey(),
        title: '',
        prices: [{ key: nextPriceEditorKey(), value: null, description: '' }],
    });
};

const removePriceCategory = (index) => {
    const [removed] = form.priceCategories.splice(index, 1);
    if (removed?.id) {
        removedPriceCategoryIds.value = [...new Set([...removedPriceCategoryIds.value, removed.id])];
    }
};

const addPrice = (category) => {
    category.prices.push({ key: nextPriceEditorKey(), value: null, description: '' });
};

const removePrice = (category, index) => {
    const [removed] = category.prices.splice(index, 1);
    if (removed?.id) removedPriceIds.value = [...new Set([...removedPriceIds.value, removed.id])];
};

const mapPriceCategories = () => form.priceCategories.map((category) => ({
    ...(category.id ? { id: category.id } : {}),
    title: category.title,
    prices: category.prices.map((price) => ({
        ...(price.id ? { id: price.id } : {}),
        value: toNumber(price.value),
        description: price.description || '',
    })),
}));

const removedTagIdsForPayload = () => {
    const current = new Set(form.tagsIds);
    return (initialEvent.value?.tags ?? [])
        .map((tag) => tag.id)
        .filter((id) => id && !current.has(id));
};

const mapRolesPayload = () => form.roles.map((role) => ({
    ...(role.id ? { id: role.id } : {}),
    title: role.title,
    ...(role.ratingSystem === 'Brs' ? { ratingSystem: 'Brs' } : {}),
    ...(role.defaultRatingCategory?.id ? { defaultRatingCategoryId: role.defaultRatingCategory.id } : {}),
    ...(role.defaultCommentForRating ? { defaultCommentForRating: role.defaultCommentForRating } : {}),
    staff: role.staff.map((staff) => ({
        ...(staff.id ? { id: staff.id } : {}),
        ...(staff.mode === 'system' && staff.userId ? { user: staff.userId } : {}),
        ...(staff.mode === 'external'
            ? {
                externalPerson: {
                    surname: staff.externalPerson?.surname || null,
                    name: staff.externalPerson?.name || null,
                    patronymic: staff.externalPerson?.patronymic || null,
                },
            }
            : {}),
        ...(staff.position ? { position: staff.position } : {}),
        ...(staff.contacts ? { contacts: staff.contacts } : {}),
        isManualCheckInManager: Boolean(staff.isManualCheckInManager),
    })),
}));

const removedRoleIdsForPayload = () => {
    const current = new Set(form.roles.map((role) => role.id).filter(Boolean));
    return (initialEvent.value?.roles ?? [])
        .map((role) => role.id)
        .filter((id) => id && !current.has(id));
};

const removedStaffIdsForPayload = () => {
    const current = new Set(
        form.roles.flatMap((role) => role.staff.map((staff) => staff.id).filter(Boolean)),
    );
    const initialStaff = (initialEvent.value?.roles ?? []).flatMap((role) => role.staff ?? []);

    return initialStaff
        .map((staff) => staff.id)
        .filter((id) => id && !current.has(id));
};

const buildPayload = () => ({
    title: form.title,
    description: form.description,
    level: form.level || null,
    statement: isEditing.value ? form.statement : 'Draft',
    startDateTime: toIso(form.startDateTime),
    endDateTime: toIso(form.endDateTime),
    qrCheckInIsActive: Boolean(form.qrCheckInIsActive),
    manualCheckInIsActive: Boolean(form.manualCheckInIsActive),
    tagsIds: form.tagsIds,
    locations: form.locations.map((location) => ({
        ...(location.id ? { id: location.id } : {}),
        title: location.title || null,
        address: location.address,
        date: toIso(location.date),
    })),
    links: form.links.map((link) => ({
        ...(link.id ? { id: link.id } : {}),
        title: link.title,
        address: link.address,
    })),
    participantCategories: form.participantCategories.map((category) => ({
        ...(category.id ? { id: category.id } : {}),
        title: category.title,
        startRegistrationTime: toIso(category.startRegistrationTime),
        endRegistrationTime: toIso(category.endRegistrationTime),
        maxParticipants: category.maxParticipants,
        lockingWhenMax: category.lockingWhenMax,
        defaultRatingCategoryId: category.defaultRatingCategory?.id ?? null,
        defaultCommentForRating: category.defaultCommentForRating || '',
        ratingSystem: category.ratingSystem || null,
    })),
    metas: form.metas.filter(isCoverMeta),
    priceCategories: mapPriceCategories(),
    removedTagsIds: removedTagIdsForPayload(),
    removedLocationsIds: removedLocationIds.value,
    removedLinksIds: removedLinkIds.value,
    removedMetasIds: removedCoverMetaIds.value,
    removedPriceCategoriesIds: removedPriceCategoryIds.value,
    removedPricesIds: removedPriceIds.value,
    removedParticipantCategoriesIds: removedParticipantCategoryIds.value,
    roles: mapRolesPayload(),
    removedRolesIds: removedRoleIdsForPayload(),
    removedStaffIds: removedStaffIdsForPayload(),
});

const validateRoles = () => {
    for (const role of form.roles) {
        if (!String(role.title ?? '').trim()) {
            return 'Укажите название роли';
        }

        if (role.ratingSystem !== 'Brs') {
            continue;
        }

        if (!role.defaultRatingCategory?.id) {
            return `Выберите категорию БРС для роли «${role.title}»`;
        }

        if (!String(role.defaultCommentForRating ?? '').trim()) {
            return `Укажите комментарий для начисления для роли «${role.title}»`;
        }
    }

    return '';
};

const validate = () => {
    if (!form.title.trim()) return 'Укажите название мероприятия';
    if (!form.description.trim()) return 'Укажите описание мероприятия';
    if (!form.startDateTime || !form.endDateTime) return 'Укажите даты начала и окончания';
    if (form.startDateTime >= form.endDateTime) return 'Дата окончания должна быть позже начала';

    for (const category of form.priceCategories) {
        if (!category.title.trim()) return 'Укажите название категории цен';

        for (const price of category.prices) {
            const value = toNumber(price.value);
            if (value === null) return 'Укажите стоимость для каждой цены';
            if (value < 0) return 'Стоимость не может быть отрицательной';
        }
    }

    return '';
};

const openPreview = () => {
    previewEvent.value = normalizeEvent({
        ...buildPayload(),
        id: 'preview',
        cover: coverPreview.value || getCoverUrlFromMetas(form.metas),
        tags: tagPickerRef.value?.selectedTags ?? [],
        createdAt: new Date().toISOString(),
    });
    isPreviewVisible.value = true;
};

const validateScalar = () => {
    if (!form.title.trim()) return 'Укажите название мероприятия';
    if (!form.description.trim()) return 'Укажите описание мероприятия';
    if (!form.startDateTime || !form.endDateTime) return 'Укажите даты начала и окончания';
    if (form.startDateTime >= form.endDateTime) return 'Дата окончания должна быть позже начала';
    return '';
};

const validatePrices = () => {
    for (const category of form.priceCategories) {
        if (!String(category.title ?? '').trim()) return PRICE_VALIDATION_MESSAGES[0];

        for (const price of category.prices) {
            const value = toNumber(price.value);
            if (value === null) return PRICE_VALIDATION_MESSAGES[1];
            if (value < 0) return PRICE_VALIDATION_MESSAGES[2];
        }
    }

    return '';
};

const shouldSendStatement = () => {
    if (isEventAdmin.value) return true;
    if (!isEventManager.value) return false;

    return (form.statement ?? 'Draft') !== (initialEvent.value?.statement ?? 'Draft');
};

const buildScalarPayload = () => {
    const updateMask = [
        'title',
        'start_date_time',
        'end_date_time',
        'description',
        'level',
        'qr_check_in_is_active',
        'manual_check_in_is_active',
    ];
    const sendStatement = shouldSendStatement();
    if (sendStatement) updateMask.push('statement');

    return {
        title: form.title,
        description: form.description,
        level: form.level || '',
        startDateTime: toIso(form.startDateTime),
        endDateTime: toIso(form.endDateTime),
        qrCheckInIsActive: Boolean(form.qrCheckInIsActive),
        manualCheckInIsActive: Boolean(form.manualCheckInIsActive),
        ...(sendStatement ? { statement: form.statement } : {}),
        updateMask,
    };
};

const save = async () => {
    validationError.value = validateScalar();
    if (validationError.value || saving.value) {
        if (validationError.value) activeTab.value = 'general';
        return;
    }

    saving.value = true;
    try {
        await updateEvent(route.params.eventId, buildScalarPayload(), isEventAdmin.value);

        if (initialEvent.value) {
            Object.assign(initialEvent.value, {
                title: form.title,
                description: form.description,
                level: form.level || '',
                startDateTime: toIso(form.startDateTime),
                endDateTime: toIso(form.endDateTime),
                qrCheckInIsActive: Boolean(form.qrCheckInIsActive),
                manualCheckInIsActive: Boolean(form.manualCheckInIsActive),
                ...(shouldSendStatement() ? { statement: form.statement } : {}),
            });
        }

        toast.add({ severity: 'success', summary: 'Поля мероприятия сохранены', life: 2000 });
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getErrorMessage(error),
            life: 4000,
        });
    } finally {
        saving.value = false;
    }
};

const saveCover = () => runSection('metas', async () => {
    const eventId = route.params.eventId;
    const su = isEventAdmin.value;
    const { updated, created, removed } = diffById(
        (initialEvent.value?.metas ?? []).filter(isCoverMeta),
        form.metas.filter(isCoverMeta),
    );

    const payloadOf = (meta) => ({
        title: meta.title || 'cover',
        filePurpose: meta.filePurpose || 'Label',
        ...(meta.data ? { data: meta.data } : {}),
        ...(meta.data ? { updateMask: ['title', 'file_purpose', 'data'] } : { updateMask: ['title', 'file_purpose'] }),
    });

    for (const meta of removed) {
        await deleteEventMeta(eventId, meta.id, su);
    }
    for (const meta of updated) {
        await updateEventMeta(eventId, meta.id, payloadOf(meta), su);
        delete meta.data;
    }
    for (const meta of created) {
        const response = await addEventMeta(eventId, payloadOf(meta), su);
        meta.id = response?.data?.id ?? null;
        delete meta.data;
    }

    initialEvent.value = {
        ...(initialEvent.value ?? {}),
        metas: form.metas.map((meta) => ({
            id: meta.id ?? null,
            title: meta.title,
            filePurpose: meta.filePurpose || 'Label',
        })),
    };
}, 'Обложка сохранена');

const onDocumentsSelected = async (files = []) => {
    const list = Array.isArray(files) ? files : [];

    for (const file of list) {
        if (!file) continue;

        if (file.size > MAX_DOCUMENT_SIZE) {
            toast.add({
                severity: 'error',
                summary: 'Файл слишком большой',
                detail: `«${file.name}» больше 20 МБ`,
                life: 4000,
            });
            continue;
        }

        try {
            const dataUrl = await readImageAsDataUrl(file);
            const data = toBase64FromDataUrl(dataUrl);
            if (!data) throw new Error('Invalid file data');

            form.metas.push({
                title: file.name || 'document',
                filePurpose: 'Document',
                data,
            });
        } catch {
            toast.add({
                severity: 'error',
                summary: 'Ошибка',
                detail: `Не удалось загрузить «${file.name}»`,
                life: 3000,
            });
        }
    }
};

const removeDocument = (meta) => {
    const index = form.metas.indexOf(meta);
    if (index >= 0) form.metas.splice(index, 1);
};

const downloadDocument = async (meta) => {
    try {
        if (meta.id) {
            const response = await getEventMetaFile(meta.id);
            triggerDownload(response.data, meta.title || 'document');
            return;
        }

        if (meta.data) {
            triggerDownload(base64ToBlob(meta.data), meta.title || 'document');
        }
    } catch {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: 'Не удалось скачать документ',
            life: 3000,
        });
    }
};

const saveDocuments = () => runSection('documents', async () => {
    const eventId = route.params.eventId;
    const su = isEventAdmin.value;
    const current = form.metas.filter(isDocumentMeta);
    const { updated, created, removed } = diffById(initialDocuments.value, current);

    for (const meta of removed) {
        await deleteEventMeta(eventId, meta.id, su);
    }

    for (const meta of updated) {
        await updateEventMeta(eventId, meta.id, {
            title: meta.title || 'document',
            filePurpose: 'Document',
            ...(meta.data ? { data: meta.data } : {}),
            updateMask: meta.data ? ['title', 'file_purpose', 'data'] : ['title', 'file_purpose'],
        }, su);
        delete meta.data;
    }

    for (const meta of created) {
        const response = await addEventMeta(eventId, {
            title: meta.title || 'document',
            filePurpose: 'Document',
            data: meta.data,
        }, su);
        meta.id = response?.data?.id ?? null;
        delete meta.data;
    }

    initialDocuments.value = current
        .filter((meta) => meta.id)
        .map((meta) => ({ id: meta.id, title: meta.title }));

    initialEvent.value = {
        ...(initialEvent.value ?? {}),
        metas: form.metas.map((meta) => ({
            id: meta.id ?? null,
            title: meta.title,
            filePurpose: meta.filePurpose || 'Document',
        })),
    };
}, 'Документы сохранены');

const isSimilarSelected = (id) => form.similarIds.includes(id);

const toggleSimilar = (event) => {
    const id = event?.id;
    if (!id || id === route.params.eventId) return;

    similarEventsById.value = { ...similarEventsById.value, [id]: normalizeEvent(event) };

    form.similarIds = form.similarIds.includes(id)
        ? form.similarIds.filter((value) => value !== id)
        : [...form.similarIds, id];
};

const removeSimilar = (id) => {
    form.similarIds = form.similarIds.filter((value) => value !== id);
};

const openSimilarPreview = (event) => {
    previewEvent.value = normalizeEvent(event);
    isPreviewVisible.value = true;
};

const runSimilarSearch = async () => {
    const eventId = route.params.eventId;
    const filters = {};
    const title = similarQuery.value.trim();

    if (title) filters.Title = title;
    if (similarTagsIds.value.length) filters.TagsIds = [...similarTagsIds.value];

    similarLoading.value = true;
    try {
        const result = await getOpenEvents(filters);
        let events = normalizeEvents(result.entities ?? []);

        if (eventId) events = events.filter((event) => event.id !== eventId);
        if (similarTagsIds.value.length) {
            events = events.filter((event) => (
                similarTagsIds.value.every((tagId) => event.tagIds.includes(tagId))
            ));
        }

        similarResults.value = events;
    } catch {
        similarResults.value = [];
    } finally {
        similarLoading.value = false;
    }
};

const scheduleSimilarSearch = () => {
    window.clearTimeout(similarSearchTimer);
    similarSearchTimer = window.setTimeout(runSimilarSearch, 300);
};

watch([similarQuery, similarTagsIds], () => {
    similarSearched.value = true;
    scheduleSimilarSearch();
});

watch(activeTab, (tab) => {
    if (tab === 'similar' && !similarSearched.value) {
        similarSearched.value = true;
        runSimilarSearch();
    }
});

const saveSimilarEvents = () => runSection('similar', async () => {
    const eventId = route.params.eventId;
    const su = isEventAdmin.value;
    const initial = new Set(initialSimilarIds.value);
    const current = [...form.similarIds];
    const currentSet = new Set(current);
    const added = current.filter((id) => !initial.has(id));
    const removed = [...initial].filter((id) => !currentSet.has(id));

    if (!added.length && !removed.length) {
        return;
    }

    if (removed.length) {
        await removeEventSimilarEvents(eventId, su);
        for (const id of current) {
            await addEventSimilarEvent(eventId, id, su);
        }
    } else {
        for (const id of added) {
            await addEventSimilarEvent(eventId, id, su);
        }
    }

    initialSimilarIds.value = [...current];
    initialEvent.value = {
        ...(initialEvent.value ?? {}),
        similarEvents: current
            .map((id) => similarEventsById.value[id])
            .filter(Boolean),
    };
}, 'Похожие мероприятия сохранены');

const saveTags = () => runSection('tags', async () => {
    const eventId = route.params.eventId;
    const su = isEventAdmin.value;
    const initialIds = new Set((initialEvent.value?.tags ?? []).map((tag) => tag.id));
    const currentIds = new Set(form.tagsIds);

    for (const tagId of initialIds) {
        if (!currentIds.has(tagId)) await removeEventTag(eventId, tagId, su);
    }
    for (const tagId of currentIds) {
        if (!initialIds.has(tagId)) await addEventTag(eventId, tagId, su);
    }

    const selectedTags = tagPickerRef.value?.selectedTags ?? [];
    initialEvent.value = {
        ...(initialEvent.value ?? {}),
        tags: selectedTags.length
            ? selectedTags.map((tag) => ({ id: tag.id, title: tag.title }))
            : form.tagsIds.map((id) => ({ id })),
    };
}, 'Теги сохранены');

const saveLocations = () => runSection('locations', async () => {
    const eventId = route.params.eventId;
    const su = isEventAdmin.value;
    const { updated, created, removed } = diffById(initialEvent.value?.locations ?? [], form.locations);

    const payloadOf = (location) => ({
        title: location.title || null,
        address: location.address || '',
        date: toIso(location.date),
        updateMask: ['title', 'address', 'date'],
    });

    for (const location of removed) {
        await deleteEventLocation(eventId, location.id, su);
    }
    for (const location of updated) {
        await updateEventLocation(eventId, location.id, payloadOf(location), su);
    }
    for (const location of created) {
        const response = await addEventLocation(eventId, payloadOf(location), su);
        location.id = response?.data?.id ?? null;
    }

    initialEvent.value = {
        ...(initialEvent.value ?? {}),
        locations: form.locations.map((location) => ({
            id: location.id ?? null,
            title: location.title,
            address: location.address,
            date: toIso(location.date),
        })),
    };
}, 'Места сохранены');

const saveLinks = () => runSection('links', async () => {
    const eventId = route.params.eventId;
    const su = isEventAdmin.value;
    const { updated, created, removed } = diffById(initialEvent.value?.links ?? [], form.links);

    const payloadOf = (link) => ({
        title: link.title || '',
        address: link.address || '',
        updateMask: ['title', 'address'],
    });

    for (const link of removed) {
        await deleteEventLink(eventId, link.id, su);
    }
    for (const link of updated) {
        await updateEventLink(eventId, link.id, payloadOf(link), su);
    }
    for (const link of created) {
        const response = await addEventLink(eventId, payloadOf(link), su);
        link.id = response?.data?.id ?? null;
    }

    initialEvent.value = {
        ...(initialEvent.value ?? {}),
        links: form.links.map((link) => ({
            id: link.id ?? null,
            title: link.title,
            address: link.address,
        })),
    };
}, 'Ссылки сохранены');

const savePrices = () => runSection('prices', async () => {
    const eventId = route.params.eventId;
    const su = isEventAdmin.value;
    const validation = validatePrices();
    if (validation) {
        validationError.value = validation;
        activeTab.value = 'prices';
        throw new Error(validation);
    }

    const initialCategories = initialEvent.value?.priceCategories ?? [];
    const initialCategoryById = new Map(
        initialCategories.filter((category) => category.id).map((category) => [category.id, category]),
    );
    const currentCategoryIds = new Set(form.priceCategories.filter((category) => category.id).map((category) => category.id));

    const initialPricesByCategory = new Map();
    initialCategories.forEach((category) => {
        initialPricesByCategory.set(category.id, category.prices ?? []);
    });

    for (const category of initialCategories) {
        if (category.id && !currentCategoryIds.has(category.id)) {
            await deleteEventPriceCategory(eventId, category.id, su);
        }
    }

    for (const category of form.priceCategories) {
        const isNewCategory = !category.id;
        if (isNewCategory) {
            const response = await addEventPriceCategory(eventId, { title: category.title || '' }, su);
            category.id = response?.data?.id ?? null;
        } else {
            await updateEventPriceCategory(eventId, category.id, {
                title: category.title || '',
                updateMask: ['title'],
            }, su);
        }

        const initialPrices = isNewCategory
            ? []
            : (initialPricesByCategory.get(category.id) ?? initialCategoryById.get(category.id)?.prices ?? []);
        const initialPriceById = new Map(
            initialPrices.filter((price) => price.id).map((price) => [price.id, price]),
        );
        const currentPriceIds = new Set(category.prices.filter((price) => price.id).map((price) => price.id));

        for (const price of initialPrices) {
            if (price.id && !currentPriceIds.has(price.id)) {
                await deleteEventPrice(eventId, price.id, su);
            }
        }

        for (const price of category.prices) {
            const payload = {
                value: toNumber(price.value) ?? 0,
                description: price.description || '',
                updateMask: ['value', 'description'],
            };

            if (price.id) {
                await updateEventPrice(eventId, price.id, payload, su);
            } else {
                const response = await addEventPrice(eventId, category.id, payload, su);
                price.id = response?.data?.id ?? null;
            }
        }
    }

    initialEvent.value = {
        ...(initialEvent.value ?? {}),
        priceCategories: form.priceCategories.map((category) => ({
            id: category.id ?? null,
            title: category.title,
            prices: category.prices.map((price) => ({
                id: price.id ?? null,
                value: toNumber(price.value),
                description: price.description || '',
            })),
        })),
    };
}, 'Цены сохранены');

const saveParticipantCategories = () => runSection('participants', async () => {
    const eventId = route.params.eventId;
    const su = isEventAdmin.value;

    for (const category of form.participantCategories) {
        if (!String(category.title ?? '').trim()) {
            activeTab.value = 'participants';
            throw new Error('Укажите название категории участников');
        }

        if (!category.startRegistrationTime) {
            activeTab.value = 'participants';
            throw new Error('Укажите начало регистрации для категории участников');
        }

        if (category.ratingSystem === 'Brs') {
            if (!category.defaultRatingCategory?.id) {
                activeTab.value = 'participants';
                throw new Error(`Выберите категорию БРС для категории «${category.title}»`);
            }

            if (!String(category.defaultCommentForRating ?? '').trim()) {
                activeTab.value = 'participants';
                throw new Error(`Укажите комментарий для начисления для категории «${category.title}»`);
            }
        }
    }

    const { updated, created, removed } = diffById(
        initialEvent.value?.participantCategories ?? [],
        form.participantCategories,
    );

    const payloadOf = (category) => ({
        title: category.title || '',
        startRegistrationTime: toIso(category.startRegistrationTime),
        endRegistrationTime: toIso(category.endRegistrationTime),
        maxParticipants: category.maxParticipants ?? null,
        lockingWhenMax: Boolean(category.lockingWhenMax),
        defaultRatingCategoryId: category.defaultRatingCategory?.id ?? null,
        defaultCommentForRating: category.defaultCommentForRating || '',
        ratingSystem: category.ratingSystem || null,
        updateMask: [
            'title',
            'start_registration_time',
            'end_registration_time',
            'max_participants',
            'locking_when_max',
            'default_rating_category_id',
            'default_comment_for_rating',
            'rating_system',
        ],
    });

    for (const category of removed) {
        await deleteEventParticipantCategory(eventId, category.id, su);
    }
    for (const category of updated) {
        await updateEventParticipantCategory(eventId, category.id, payloadOf(category), su);
    }
    for (const category of created) {
        const response = await addEventParticipantCategory(eventId, payloadOf(category), su);
        category.id = response?.data?.id ?? null;
    }

    initialEvent.value = {
        ...(initialEvent.value ?? {}),
        participantCategories: form.participantCategories.map((category) => ({
            id: category.id ?? null,
            title: category.title,
            startRegistrationTime: toIso(category.startRegistrationTime),
            endRegistrationTime: toIso(category.endRegistrationTime),
            maxParticipants: category.maxParticipants ?? null,
            lockingWhenMax: Boolean(category.lockingWhenMax),
            ratingSystem: category.ratingSystem || null,
            defaultRatingCategoryId: category.defaultRatingCategory?.id ?? null,
            defaultCommentForRating: category.defaultCommentForRating || '',
        })),
    };
}, 'Категории участников сохранены');

const qrSettingPayload = (settings) => ({
    code: settings.code || '',
    form: settings.form || '',
    color: settings.color || '',
    backgroundColor: settings.backgroundColor || '',
});

const saveAccessControl = () => runSection('accessControl', async () => {
    const eventId = route.params.eventId;
    const su = isEventAdmin.value;

    if (form.qrCheckInIsActive) {
        const hasEmptyCode = form.qrsSettings.some((settings) => !String(settings.code ?? '').trim());
        if (hasEmptyCode) {
            activeTab.value = 'participants';
            throw new Error('Укажите код для каждого QR');
        }
    }

    await updateEvent(eventId, {
        qrCheckInIsActive: Boolean(form.qrCheckInIsActive),
        manualCheckInIsActive: Boolean(form.manualCheckInIsActive),
        updateMask: ['qr_check_in_is_active', 'manual_check_in_is_active'],
    }, su);

    const { updated, created, removed } = diffById(
        initialEvent.value?.qrsSettings ?? [],
        form.qrsSettings,
    );

    for (const settings of removed) {
        await deleteEventQrSetting(eventId, settings.id, su);
    }

    for (const settings of updated) {
        await updateEventQrSetting(eventId, settings.id, {
            ...qrSettingPayload(settings),
            updateMask: ['code', 'form', 'color', 'background_color'],
        }, su);
    }

    for (const settings of created) {
        const response = await addEventQrSetting(eventId, qrSettingPayload(settings), su);
        settings.id = response?.data?.id ?? null;
    }

    if (initialEvent.value) {
        initialEvent.value = {
            ...initialEvent.value,
            qrCheckInIsActive: Boolean(form.qrCheckInIsActive),
            manualCheckInIsActive: Boolean(form.manualCheckInIsActive),
            qrsSettings: form.qrsSettings.map((settings) => ({
                id: settings.id ?? null,
                code: settings.code,
                form: settings.form,
                color: settings.color,
                backgroundColor: settings.backgroundColor,
            })),
        };
    }
}, 'Настройки контроля посещения сохранены');

const samePerson = (initialStaff, staff) => {
    const initialUserId = initialStaff?.userId ?? initialStaff?.user?.id ?? null;

    if (staff.mode === 'system') {
        return Boolean(initialUserId) && staff.userId === initialUserId;
    }

    if (initialUserId) return false;

    const initialPerson = initialStaff?.externalPerson ?? {};
    const currentPerson = staff.externalPerson ?? {};
    const normalize = (value) => String(value ?? '').trim();

    return normalize(initialPerson.surname) === normalize(currentPerson.surname)
        && normalize(initialPerson.name) === normalize(currentPerson.name)
        && normalize(initialPerson.patronymic) === normalize(currentPerson.patronymic);
};

const buildStaffPayload = (staff) => ({
    ...(staff.mode === 'system'
        ? { user: staff.userId }
        : {
            externalPerson: {
                surname: staff.externalPerson?.surname || null,
                name: staff.externalPerson?.name || null,
                patronymic: staff.externalPerson?.patronymic || null,
            },
        }),
    position: staff.position || '',
    contacts: staff.contacts || '',
    isManualCheckInManager: Boolean(staff.isManualCheckInManager),
});

const buildRolePayload = (role) => ({
    title: role.title || '',
    defaultRatingCategoryId: role.defaultRatingCategory?.id ?? null,
    defaultCommentForRating: role.defaultCommentForRating || '',
    ratingSystem: role.ratingSystem || null,
});

const saveRoles = () => runSection('roles', async () => {
    const eventId = route.params.eventId;
    const su = isEventAdmin.value;

    const roleError = validateRoles();
    if (roleError) {
        activeTab.value = 'roles';
        throw new Error(roleError);
    }

    const initialRoles = initialEvent.value?.roles ?? [];
    const initialStaff = new Map();
    initialRoles.forEach((role) => (role.staff ?? []).forEach((staff) => initialStaff.set(staff.id, staff)));
    const currentRoleIds = new Set(form.roles.filter((role) => role.id).map((role) => role.id));
    const currentStaffIds = new Set(
        form.roles.flatMap((role) => role.staff.filter((staff) => staff.id).map((staff) => staff.id)),
    );

    for (const staffId of initialStaff.keys()) {
        if (!currentStaffIds.has(staffId)) await deleteEventRoleStaff(eventId, staffId, su);
    }
    for (const role of initialRoles) {
        if (role.id && !currentRoleIds.has(role.id)) await deleteEventRole(eventId, role.id, su);
    }

    for (const role of form.roles) {
        if (role.id) {
            await updateEventRole(eventId, role.id, {
                ...buildRolePayload(role),
                updateMask: [
                    'title',
                    'default_rating_category_id',
                    'default_comment_for_rating',
                    'rating_system',
                ],
            }, su);
        } else {
            const response = await addEventRole(eventId, buildRolePayload(role), su);
            role.id = response?.data?.id ?? null;
        }

        for (const staff of role.staff) {
            const initialStaffItem = staff.id ? initialStaff.get(staff.id) : null;
            const personChanged = Boolean(initialStaffItem) && !samePerson(initialStaffItem, staff);

            if (staff.id && !personChanged) {
                await updateEventRoleStaff(eventId, staff.id, {
                    ...buildStaffPayload(staff),
                    updateMask: ['contacts', 'position', 'is_manual_check_in_manager'],
                }, su);
                continue;
            }

            if (staff.id && personChanged) {
                await deleteEventRoleStaff(eventId, staff.id, su);
            }

            const response = await addEventRoleStaff(eventId, role.id, buildStaffPayload(staff), su);
            staff.id = response?.data?.id ?? null;
        }
    }

    initialEvent.value = {
        ...(initialEvent.value ?? {}),
        roles: form.roles.map((role) => ({
            id: role.id ?? null,
            title: role.title,
            ratingSystem: role.ratingSystem || null,
            defaultRatingCategoryId: role.defaultRatingCategory?.id ?? null,
            defaultCommentForRating: role.defaultCommentForRating || '',
            staff: role.staff.map((staff) => ({
                id: staff.id ?? null,
                userId: staff.mode === 'system' ? staff.userId : null,
                externalPerson: staff.mode === 'external'
                    ? {
                        surname: staff.externalPerson?.surname || null,
                        name: staff.externalPerson?.name || null,
                        patronymic: staff.externalPerson?.patronymic || null,
                    }
                    : null,
                contacts: staff.contacts || '',
                position: staff.position || '',
                isManualCheckInManager: Boolean(staff.isManualCheckInManager),
            })),
        })),
    };
}, 'Роли сохранены');

const runStaffPoints = async (staff, action, { onSuccess, successMessage }) => {
    if (!staff?.id || savingPointsIds.value.includes(staff.id)) return;

    savingPointsIds.value = [...savingPointsIds.value, staff.id];

    try {
        const su = isEventAdmin.value;

        if (action === 'accrue') {
            await accrueStaffPoints(route.params.eventId, staff.id, su);
        } else {
            await withdrawStaffPoints(route.params.eventId, staff.id, su);
        }

        onSuccess();
        toast.add({ severity: 'success', summary: successMessage, life: 2000 });
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getErrorMessage(error),
            life: 4000,
        });
    } finally {
        savingPointsIds.value = savingPointsIds.value.filter((id) => id !== staff.id);
    }
};

const onAccrueStaffPoints = ({ staff } = {}) => {
    if (!staff?.id) return;

    runStaffPoints(staff, 'accrue', {
        onSuccess: () => {
            staff.isPaid = true;
        },
        successMessage: 'Баллы начислены',
    });
};

const onWithdrawStaffPoints = ({ staff } = {}) => {
    if (!staff?.id) return;

    confirm.require({
        header: 'Снятие начисления',
        message: 'Снять начисление баллов с сотрудника?',
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: 'Снять',
        rejectLabel: 'Отмена',
        acceptProps: { severity: 'danger' },
        rejectProps: { severity: 'secondary', outlined: true },
        accept: () => {
            runStaffPoints(staff, 'withdraw', {
                onSuccess: () => {
                    staff.isPaid = false;
                },
                successMessage: 'Начисление снято',
            });
        },
    });
};

onMounted(loadEvent);
</script>

<style scoped>
.event-editor-page {
    padding: 10px 0 2.5rem;
}

.content-wrapper {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: var(--app-page-padding-y) var(--app-page-padding-x) 1.5rem;
    color: var(--p-text-color);
}

.event-editor-titlebar {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 1rem;
    padding: 1rem 1.25rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 15%, var(--p-grey-4));
    border-radius: 20px;
    background:
        radial-gradient(circle at top left, rgba(var(--p-blue-500-rgb), 0.12), transparent 38%),
        linear-gradient(135deg, var(--p-bg-color-1), var(--p-grey-7));
    box-shadow: 0 14px 34px rgba(15, 23, 42, 0.07);
}

.event-editor-back {
    flex-shrink: 0;
}

.event-editor-title-field {
    min-width: 0;
}

.event-title-input {
    width: 100%;
    padding: 0.25rem 0 0.55rem;
    color: var(--p-text-color);
    font-size: clamp(1.5rem, 1.25rem + 1vw, 2.15rem);
    font-weight: 750;
    letter-spacing: -0.025em;
    background: transparent;
    border: 0;
    border-bottom: 1px solid rgba(var(--p-blue-500-rgb), 0.24);
    border-radius: 0;
    box-shadow: none;
}

.event-title-input:focus,
.event-title-input:focus-visible {
    outline: none;
    border-bottom-color: var(--p-primary-color);
    box-shadow: none;
}

.event-title-input::placeholder {
    color: var(--p-text-muted-color, var(--p-grey-2));
    opacity: 0.75;
}

.event-title-text {
    margin: 0;
    padding: 0.25rem 0 0.55rem;
    overflow: hidden;
    color: var(--p-text-color);
    font-size: clamp(1.5rem, 1.25rem + 1vw, 2.15rem);
    font-weight: 750;
    letter-spacing: -0.025em;
    white-space: nowrap;
    text-overflow: ellipsis;
    border-bottom: 1px solid transparent;
}

.event-title-input--invalid {
    border-bottom-color: var(--p-red-500);
}

.event-title-error {
    margin-top: 0.4rem;
}

.event-editor-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.6rem;
    flex-wrap: wrap;
}

.event-editor-section-actions {
    display: flex;
    justify-content: flex-end;
    padding-top: 0.75rem;
    margin-top: 0.5rem;
    border-top: 1px solid var(--p-grey-5);
}

.event-editor-tabs {
    overflow: hidden;
    border: 1px solid var(--p-content-border-color, var(--p-grey-5));
    border-radius: 18px;
    background: color-mix(in srgb, var(--p-bg-color-1) 94%, transparent);
    box-shadow: 0 12px 28px rgba(15, 23, 42, 0.05);
}

.event-editor-tabs :deep(.p-tabs),
.event-editor-tabs :deep(.p-tabpanels) {
    max-width: 100%;
}

.event-editor-tabs :deep(.p-tablist) {
    border-bottom: 1px solid var(--p-grey-5);
}

.event-editor-tabs :deep(.p-tablist-tab-list) {
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: thin;
}

.event-editor-tabs :deep(.p-tab) {
    white-space: nowrap;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-weight: 600;
}

.event-editor-tabs :deep(.p-tab[aria-selected='true']) {
    color: var(--p-primary-color);
}

.event-editor-tabs :deep(.p-tabpanels) {
    padding: 0;
}

.event-editor-tab-content {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1.25rem;
}

.event-editor-card {
    padding: 1.25rem;
    border: 1px solid var(--p-grey-5);
    border-radius: 18px;
    background: var(--p-bg-color-1);
}

.event-editor-loading {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    min-height: 220px;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.event-editor-form-grid {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 1rem;
}

.event-editor-span-4 {
    grid-column: span 4;
}

.event-editor-span-6 {
    grid-column: span 6;
}

.event-editor-span-8 {
    grid-column: span 8;
}

.event-editor-span-12 {
    grid-column: 1 / -1;
}

.event-editor-panel {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
    min-width: 0;
    padding: 1.15rem;
    border: 1px solid var(--p-content-border-color, var(--p-grey-5));
    border-radius: 16px;
    background: var(--p-bg-color-1);
}

.event-editor-panel-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    flex-wrap: wrap;
}

.event-editor-panel h2 {
    margin: 0;
    color: var(--p-text-color);
    font-size: 1rem;
    font-weight: 700;
}

.event-editor-panel-heading > span {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
}

.event-editor-field-stack {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
}

.event-editor-field {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    min-width: 0;
}

.event-editor-field label {
    color: var(--p-text-color);
    font-size: var(--app-font-sm);
    font-weight: 600;
}

.event-editor-cover-preview {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
}

.event-editor-cover-preview-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem;
    flex-wrap: wrap;
}

.event-editor-cover-preview-header > div:first-child {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
}

.event-editor-cover-preview-header strong {
    font-size: 0.95rem;
}

.event-editor-cover-preview-header span {
    color: var(--p-text-color);
    font-size: var(--app-font-sm);
    opacity: 0.7;
}

.event-editor-cover-preview-actions {
    display: flex;
    gap: 0.4rem;
    flex-wrap: wrap;
}

.event-editor-cover-frame {
    width: 100%;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    border: 1px solid var(--p-grey-4);
    border-radius: 16px;
    background: linear-gradient(135deg, var(--p-grey-6), var(--p-grey-4));
}

.event-editor-cover-frame img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.event-editor-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
    align-items: end;
}

.event-editor-qr-settings {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding-top: 0.75rem;
    border-top: 1px dashed var(--p-grey-4);
}

.event-editor-qr-settings h3 {
    margin: 0;
    color: var(--p-text-color);
    font-size: 1rem;
    font-weight: 700;
}

.event-editor-qr-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 0.75rem;
}

.event-editor-qr-card {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.65rem;
    border: 1px solid var(--p-grey-4);
    border-radius: 0.85rem;
    background: var(--p-bg-color-1);
}

.event-editor-qr-thumb {
    flex: 0 0 auto;
    padding: 4px;
    border: 1px solid var(--p-grey-5);
    border-radius: 10px;
}

.event-editor-qr-meta {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 0.15rem;
    min-width: 0;
}

.event-editor-qr-meta strong {
    overflow: hidden;
    color: var(--p-text-color);
    font-size: 0.9rem;
    font-weight: 650;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.event-editor-qr-meta span {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.78rem;
}

.event-editor-qr-actions {
    display: flex;
    flex: 0 0 auto;
    gap: 0.1rem;
}

.event-editor-doc-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.event-editor-doc-item {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.6rem 0.75rem;
    border: 1px solid var(--p-grey-4);
    border-radius: 0.75rem;
    background: var(--p-bg-color-1);
}

.event-editor-doc-icon {
    flex: 0 0 auto;
    color: var(--p-primary-color);
}

.event-editor-doc-title {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    color: var(--p-text-color);
    font-size: 0.9rem;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.event-editor-doc-actions {
    display: flex;
    flex: 0 0 auto;
    gap: 0.1rem;
}

.event-editor-similar-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 1rem;
}

.event-editor-similar-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
}

.event-editor-similar-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    max-width: 100%;
    padding: 0.3rem 0.4rem 0.3rem 0.7rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 24%, var(--p-grey-4));
    border-radius: 999px;
    background: var(--p-grey-7);
    color: var(--p-text-color);
    font-size: 0.82rem;
}

.event-editor-similar-chip-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.event-editor-similar-chip-remove {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.2rem;
    height: 1.2rem;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--p-text-muted-color, var(--p-grey-1));
    cursor: pointer;
    font: inherit;
}

.event-editor-similar-chip-remove:hover {
    color: var(--p-red-500, #ef4444);
}

.event-editor-item {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr)) auto;
    gap: 0.6rem;
    align-items: center;
    padding: 0.65rem;
    border-radius: 12px;
    background: var(--p-grey-7);
}

.event-editor-item--links {
    grid-template-columns: repeat(2, minmax(0, 1fr)) auto;
}

.event-editor-category {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.85rem;
    border-radius: 12px;
    background: var(--p-grey-7);
}

.event-editor-hint {
    margin: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
}

.event-editor-readonly-note {
    margin: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
}

.event-editor-price-category {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
    padding: 0.9rem;
    border: 1px solid var(--p-content-border-color, var(--p-grey-5));
    border-radius: 12px;
    background: var(--p-grey-7);
}

.event-editor-price-category h3 {
    margin: 0;
    color: var(--p-text-color);
    font-size: 0.95rem;
    font-weight: 700;
}

.event-editor-price-list {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
}

.event-editor-price-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr) auto;
    gap: 0.6rem;
    align-items: end;
    padding: 0.65rem;
    border-radius: 12px;
    background: var(--p-bg-color-1);
}

.event-editor-add-price {
    align-self: flex-start;
}

.event-editor-price-readonly-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.6rem 0;
    border-bottom: 1px solid var(--p-content-border-color, var(--p-grey-5));
}

.event-editor-price-readonly-row:last-child {
    border-bottom: 0;
}

.event-editor-price-readonly-row span {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
    text-align: right;
}

.event-editor-switch {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.5rem;
    color: var(--p-text-color);
    font-size: var(--app-font-sm);
}

.event-editor-remove {
    align-self: flex-start;
}

.event-editor-empty-inline {
    margin: 0;
    padding: 0.85rem 1rem;
    border: 1px dashed var(--p-grey-4);
    border-radius: 12px;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
}

.event-editor-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.65rem;
    min-height: 260px;
    padding: 2rem;
    border: 1px dashed var(--p-grey-4);
    border-radius: 16px;
    background: var(--p-bg-color-1);
    text-align: center;
}

.event-editor-empty i {
    display: grid;
    place-items: center;
    width: 3rem;
    height: 3rem;
    border-radius: 999px;
    background: rgba(var(--p-primary-500-rgb), 0.12);
    color: var(--p-primary-color);
    font-size: 1.35rem;
}

.event-editor-empty h2 {
    margin: 0;
    font-size: 1.1rem;
}

.event-editor-empty p {
    max-width: 26rem;
    margin: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.event-editor-error {
    margin: 0;
    color: var(--p-red-500);
    font-size: var(--app-font-sm);
}

.event-editor-form-error {
    padding: 0.85rem 1rem;
    border: 1px solid color-mix(in srgb, var(--p-red-500) 35%, transparent);
    border-radius: 12px;
    background: color-mix(in srgb, var(--p-red-500) 8%, transparent);
}

@media (max-width: 1200px) {
    .event-editor-span-4,
    .event-editor-span-8 {
        grid-column: 1 / -1;
    }
}

@media (max-width: 900px) {
    .event-editor-titlebar {
        grid-template-columns: auto minmax(0, 1fr);
    }

    .event-editor-actions {
        grid-column: 1 / -1;
        justify-content: stretch;
    }

    .event-editor-actions > * {
        flex: 1 1 auto;
    }

    .event-editor-span-6 {
        grid-column: 1 / -1;
    }
}

@media (max-width: 640px) {
    .event-editor-page {
        padding-top: 0;
    }

    .content-wrapper {
        padding-top: 10px;
    }

    .event-editor-titlebar {
        gap: 0.75rem;
        padding: 0.9rem;
    }

    .event-editor-tab-content {
        padding: 0.85rem;
    }

    .event-editor-panel {
        padding: 0.95rem;
    }

    .event-editor-row,
    .event-editor-item,
    .event-editor-item--links,
    .event-editor-price-row {
        grid-template-columns: minmax(0, 1fr);
    }

    .event-editor-empty {
        min-height: 200px;
        padding: 1.5rem 1rem;
    }
}
</style>
