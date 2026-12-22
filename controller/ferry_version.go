package controller

import (
	"github.com/QuantumNous/new-api/common"
	"github.com/gin-gonic/gin"
)

// GetSystemVersion returns the running version. Ferry AI shows the version
// only to the super admin, so /api/status and the response headers no longer
// carry it; the route is behind RootAuth.
func GetSystemVersion(c *gin.Context) {
	common.ApiSuccess(c, gin.H{"version": common.Version})
}
