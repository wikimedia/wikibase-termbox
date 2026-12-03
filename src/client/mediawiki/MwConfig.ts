type MwConfigValues = {
	wbRepo: {
		scriptPath: string;
	};
	wgNamespaceIds: {
		special: number;
	};
	wbMultiLingualStringLimit: number;
	wbCopyright: {
		version: string;
		messageHtml: string;
	};
	wgEditSubmitButtonLabelPublish: boolean;
	wgConfirmEditCaptchaNeededForGenericEdit: string | null;
	wbHCaptchaPrivacyPolicyHtml: string | null;
	wbEntityId: string;
	wgRevisionId: number;
	wgPageName: string;
	wgUserName: string | null;
	wgUserLanguage: string;
};

interface MwConfig {
	get<K extends keyof MwConfigValues>( key: K ): MwConfigValues[ K ];
}

export default MwConfig;
