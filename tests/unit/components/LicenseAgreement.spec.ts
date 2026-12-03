import { shallowMount } from '@vue/test-utils';
import LicenseAgreement from '@/components/LicenseAgreement.vue';
import EventEmittingButton from '@/components/EventEmittingButton.vue';
import Checkbox from '@/components/Checkbox.vue';
import mockMessageMixin from '../store/mockMessageMixin';
import newConfigMixin from '@/components/mixins/newConfigMixin';
import { MessageKey } from '@/common/MessageKey';
import hotUpdateDeep from '@wmde/vuex-helpers/dist/hotUpdateDeep';
import { NS_USER } from '@/store/namespaces';
import { USER_PREFERENCE_SET } from '@/store/user/actionTypes';
import { UserPreference } from '@/common/UserPreference';
import { ConfigOptions } from '@/components/mixins/newConfigMixin';
import { createStore } from '@/store';
import mockTempUserConfigService from '../mockTempUserConfigService';

describe( 'LicenseAgreement', () => {

	// default mixins for tests that need nothing more specific
	const messages = mockMessageMixin();
	const config = newConfigMixin( {} as ConfigOptions );
	const mixins = [ messages, config ];

	it( 'has a heading', () => {
		const expectedHeading = 'you are not logged in';
		const wrapper = shallowMount( LicenseAgreement, {
			global: { stubs: { EventEmittingButton } },
			mixins: [ mockMessageMixin( {
				[ MessageKey.LICENSE_HEADER ]: expectedHeading,
			} ), config ],
		} );

		expect( wrapper.find( '.wb-ui-license-agreement__heading' ).text() )
			.toBe( expectedHeading );
	} );

	it( 'has a message, which can contain html', () => {
		const expectedMessage = 'Accept our agreement. <strong>See here</strong> [...]';
		const wrapper = shallowMount( LicenseAgreement, {
			mixins: [
				newConfigMixin( {
					licenseAgreementInnerHtml: expectedMessage,
				} as ConfigOptions ),
				mockMessageMixin( {
					[ MessageKey.LICENSE_HEADER ]: 'abc',
				} ),
			],
		} );

		expect( wrapper.find( '.wb-ui-license-agreement__message' ).element.innerHTML ).toBe( expectedMessage );
		expect( wrapper.find( '.wb-ui-license-agreement__message strong' ).exists() ).toBeTruthy();
	} );

	it( 'ensures links open in a new tab', () => {
		const wrapper = shallowMount( LicenseAgreement, {
			mixins: [
				newConfigMixin( {
					licenseAgreementInnerHtml: `Please agree to our
						<a href="https://creativecommons.org/" rel="nofollow">terms of use</a>`,
				} as ConfigOptions ),
				messages,
			],
		} );

		const link = wrapper.find( '.wb-ui-license-agreement__message > a' );
		expect( link.attributes( 'target' ) ).toBe( '_blank' );
		expect( link.attributes( 'rel' ) ).toBe( 'nofollow noopener noreferrer' );
	} );

	it( 'shows the hCaptcha privacy notice after the buttons', () => {
		const hCaptchaConfig = newConfigMixin( { hCaptchaPrivacyPolicyHtml: '<a>hCaptcha</a>' } as ConfigOptions );
		const wrapper = shallowMount( LicenseAgreement, { mixins: [ hCaptchaConfig, messages ] } );

		const notice = wrapper.find( '.wb-ui-license-agreement__button-group + p' );
		expect( notice.find( 'a' ).attributes( 'target' ) ).toBe( '_blank' );
	} );

	it( 'hides the hCaptcha privacy notice if not configured', () => {
		const wrapper = shallowMount( LicenseAgreement, { mixins } );
		expect( wrapper.find( '.wb-ui-license-agreement__hcaptcha-notice' ).exists() ).toBe( false );
	} );

	describe( 'save / publish button', () => {
		[ [ MessageKey.PUBLISH, 'publish' ], [ MessageKey.SAVE, 'save' ] ].forEach( ( buttonConfig ) => {
			it( 'has a labelled button which emits save', () => {
				const publishConfig = newConfigMixin(
					{
						editSubmitButtonLabelPublish: ( buttonConfig[ 1 ] === 'publish' ),
						textFieldCharacterLimit: 60,
						licenseAgreementInnerHtml: '',
						copyrightVersion: '',
					},
				);
				const wrapper = shallowMount( LicenseAgreement, {
					global: {
						plugins: [ hotUpdateDeep( createStore( mockTempUserConfigService as any ), {
							modules: {
								[ NS_USER ]: {
									actions: { [ USER_PREFERENCE_SET ]: jest.fn() },
								},
							},
						} ) ],
						stubs: { EventEmittingButton },
					},
					mixins: [
						mockMessageMixin( {
							[ MessageKey.LICENSE_HEADER ]: '',
							[ buttonConfig[ 0 ] ]: buttonConfig[ 1 ],
						} ),
						publishConfig,
					],
				} );
				const button = wrapper.find( '.wb-ui-event-emitting-button--primaryProgressive' );

				expect( button.text() ).toBe( buttonConfig[ 1 ] );
				button.trigger( 'click' );
				expect( wrapper.emitted( 'save' ) ).toBeTruthy();
			} );
		} );

	} );

	it( 'has a cancel button which emits cancel', () => {
		const buttonLabel = 'cancel';
		const wrapper = shallowMount( LicenseAgreement, {
			global: { stubs: { EventEmittingButton } },
			mixins: [
				mockMessageMixin( {
					[ MessageKey.LICENSE_HEADER ]: '',
					[ MessageKey.CANCEL ]: buttonLabel,
				} ),
				config,
			],
		} );

		const button = wrapper.find( '.wb-ui-event-emitting-button--normal' );

		expect( button.text() ).toBe( buttonLabel );
		button.trigger( 'click' );
		expect( wrapper.emitted( 'cancel' ) ).toBeTruthy();
	} );

	it( 'has a checkbox that is checked by default', () => {
		const label = 'remember my choice';
		const wrapper = shallowMount( LicenseAgreement, {
			mixins: [
				mockMessageMixin( { [ MessageKey.LICENSE_AGREEMENT_ACCEPT_PERSIST ]: label } ),
				config,
			],
		} );

		const checkbox = wrapper.findComponent( Checkbox );
		expect( checkbox.exists() ).toBeTruthy();
		expect( checkbox.props( 'label' ) ).toBe( label );
		expect( checkbox.props( 'value' ) ).toBe( true );
	} );

	it( 'sets a preference if the checkbox is checked when clicking publish', () => {
		const mockSetPreference = jest.fn();
		const copyrightVersion = 'wikibase-1';
		const wrapper = shallowMount( LicenseAgreement, {
			mixins: [
				messages,
				newConfigMixin( { copyrightVersion } as ConfigOptions ),
			],
			global: {
				plugins: [ hotUpdateDeep( createStore( mockTempUserConfigService as any ), {
					modules: {
						[ NS_USER ]: {
							actions: { [ USER_PREFERENCE_SET ]: mockSetPreference },
						},
					},
				} ) ],
				stubs: { EventEmittingButton },
			},
		} );

		wrapper.find( '.wb-ui-event-emitting-button--primaryProgressive' ).trigger( 'click' );

		expect( mockSetPreference ).toHaveBeenCalledWith( expect.anything(), {
			name: UserPreference.ACKNOWLEDGED_COPYRIGHT_VERSION,
			value: copyrightVersion,
		} );
	} );

	it( 'unsets the "remember my choice" preference when unchecking the checkbox and clicking publish', () => {
		const mockSetPreference = jest.fn();
		const wrapper = shallowMount( LicenseAgreement, {
			mixins,
			global: {
				plugins: [ hotUpdateDeep( createStore( mockTempUserConfigService as any ), {
					modules: {
						[ NS_USER ]: {
							actions: { [ USER_PREFERENCE_SET ]: mockSetPreference },
						},
					},
				} ) ],
				stubs: { EventEmittingButton },
			},
		} );

		wrapper.findComponent( Checkbox ).vm.$emit( 'input', false );
		wrapper.find( '.wb-ui-event-emitting-button--primaryProgressive' ).trigger( 'click' );

		expect( mockSetPreference ).toHaveBeenCalledWith( expect.anything(), {
			name: UserPreference.ACKNOWLEDGED_COPYRIGHT_VERSION,
			value: null,
		} );
	} );
} );
