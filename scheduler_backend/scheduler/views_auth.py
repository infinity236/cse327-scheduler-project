"""
Authentication views for Google OAuth2 integration.
"""
from allauth.socialaccount.providers.google.views import GoogleOAuth2Adapter
from allauth.socialaccount.providers.oauth2.client import OAuth2Client
from dj_rest_auth.registration.views import SocialLoginView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status


class GoogleLogin(SocialLoginView):
    """
    Google OAuth2 login endpoint.
    
    This view accepts a Google OAuth2 id_token from the frontend and:
    1. Validates it with Google
    2. Creates or retrieves a User account
    3. Links to existing Instructor profile if email matches
    4. Returns JWT tokens for authentication
    
    Usage:
        POST /api/auth/google/
        Body: {"id_token": "google_credential_from_frontend"}
    """
    adapter_class = GoogleOAuth2Adapter
    callback_url = "http://localhost:3000"
    client_class = OAuth2Client
    permission_classes = [AllowAny]
    
    def post(self, request, *args, **kwargs):
        # Google's credential response provides an id_token, not access_token
        # We need to map it correctly for the adapter
        if 'access_token' in request.data and 'id_token' not in request.data:
            request.data['id_token'] = request.data['access_token']
        
        self.request = request
        self.serializer = self.get_serializer(data=self.request.data)
        self.serializer.is_valid(raise_exception=True)

        self.login()
        self.get_response()
        
        # Customize the response to match the OTP login structure
        from rest_framework_simplejwt.tokens import RefreshToken
        user = self.user
        refresh = RefreshToken.for_user(user)
        
        return Response({
            "refresh": str(refresh),
            "access": str(refresh.access_token),
            "user": {
                "email": user.email,
                "is_admin": user.is_staff,
                "name": user.instructor_profile.name if hasattr(user, "instructor_profile") else user.username,
                "instructor_id": user.instructor_profile.id if hasattr(user, "instructor_profile") else None,
            }
        })
