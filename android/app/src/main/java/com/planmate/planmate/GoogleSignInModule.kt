package com.planmate.planmate

import android.os.CancellationSignal
import androidx.core.content.ContextCompat
import androidx.credentials.CredentialManager
import androidx.credentials.CredentialManagerCallback
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetCredentialResponse
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.android.libraries.identity.googleid.GoogleIdTokenParsingException

/** Credential Manager로 구글 계정을 골라 ID 토큰을 돌려준다. */
class GoogleSignInModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName() = "GoogleSignIn"

  /** serverClientId는 Android 클라이언트 ID가 아니라 웹 클라이언트 ID다. */
  @ReactMethod
  fun signIn(serverClientId: String, promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "화면을 찾을 수 없어요.")
      return
    }

    val request =
        GetCredentialRequest.Builder()
            .addCredentialOption(GetSignInWithGoogleOption.Builder(serverClientId).build())
            .build()

    CredentialManager.create(activity)
        .getCredentialAsync(
            activity,
            request,
            CancellationSignal(),
            ContextCompat.getMainExecutor(activity),
            object : CredentialManagerCallback<GetCredentialResponse, GetCredentialException> {
              override fun onResult(result: GetCredentialResponse) {
                val credential = result.credential
                if (credential is CustomCredential &&
                    credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                  try {
                    promise.resolve(GoogleIdTokenCredential.createFrom(credential.data).idToken)
                  } catch (e: GoogleIdTokenParsingException) {
                    promise.reject("INVALID_TOKEN", "구글 로그인 정보를 읽지 못했어요.", e)
                  }
                } else {
                  promise.reject("UNSUPPORTED_CREDENTIAL", "지원하지 않는 로그인 정보예요.")
                }
              }

              override fun onError(e: GetCredentialException) {
                when (e) {
                  is GetCredentialCancellationException ->
                      promise.reject("CANCELED", "로그인을 취소했어요.", e)
                  is NoCredentialException ->
                      promise.reject("NO_ACCOUNT", "기기에 로그인할 구글 계정이 없어요.", e)
                  else ->
                      promise.reject("SIGN_IN_FAILED", e.message ?: "구글 로그인에 실패했어요.", e)
                }
              }
            },
        )
  }
}
