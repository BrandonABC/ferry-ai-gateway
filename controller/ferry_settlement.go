package controller

import (
	"net/http"
	"strconv"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/service"
	"github.com/gin-gonic/gin"
)

func GetFerrySettlement(c *gin.Context) {
	start, _ := strconv.ParseInt(c.Query("start_timestamp"), 10, 64)
	end, _ := strconv.ParseInt(c.Query("end_timestamp"), 10, 64)
	report, err := service.BuildFerrySettlementReport(start, end)
	if err != nil {
		common.ApiError(c, err)
		return
	}
	common.ApiSuccess(c, report)
}

type ferryChannelCostRequest struct {
	// ChannelIDs lists the channels to set; a batch-created group of channels
	// shares one cost. Cost is nil to remove their costs.
	ChannelIDs []int                     `json:"channel_ids"`
	Cost       *service.FerryChannelCost `json:"cost"`
}

// GetFerryChannelCost returns one channel's upstream cost, or null.
func GetFerryChannelCost(c *gin.Context) {
	channelID, err := strconv.Atoi(c.Param("id"))
	if err != nil || channelID <= 0 {
		common.ApiErrorStatus(c, http.StatusBadRequest, common.NewMessage("Invalid parameters"))
		return
	}
	cost, err := service.GetFerryChannelCost(channelID)
	if err != nil {
		common.ApiError(c, err)
		return
	}
	common.ApiSuccess(c, cost)
}

// UpdateFerryChannelCosts sets or removes the upstream cost of channels.
func UpdateFerryChannelCosts(c *gin.Context) {
	var request ferryChannelCostRequest
	if err := common.DecodeJson(c.Request.Body, &request); err != nil || len(request.ChannelIDs) == 0 {
		common.ApiErrorStatus(c, http.StatusBadRequest, common.NewMessage("Invalid parameters"))
		return
	}
	if err := service.SetFerryChannelCosts(request.ChannelIDs, request.Cost); err != nil {
		common.ApiError(c, err)
		return
	}
	common.ApiSuccess(c, nil)
}
