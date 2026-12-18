import {UiTemplate} from '../localization/Localized';
import {UiText} from '../localization/Localized';
/* localized dynamic props */
import Localized from '../localization/Localized';
import React, { useState, useEffect } from "react";
import {
  Container, Typography, Card, CardContent, Box, IconButton, 
  Accordion, AccordionSummary, AccordionDetails, Chip, Rating,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Grid
} from "@mui/material";
import { ArrowBack, ExpandMore, QuestionAnswer } from "@mui/icons-material";
import { useParams, useNavigate } from "react-router-dom";
import ep1 from "../api/ep1";
import global1 from "./global1";
import dayjs from "dayjs";

export default function FeedbackInternalResponses1() {
  const { feedbackId } = useParams();
  const navigate = useNavigate();
  const [responses, setResponses] = useState([]);
  const [feedbackDetails, setFeedbackDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResponses();
    fetchFeedbackDetails();
  }, [feedbackId]);

  const fetchResponses = async () => {
    try {
      const res = await ep1.get("/api/v2/getfeedbackinternalresponsesds1", {
        params: { feedbackId, colid: global1.colid }
      });
      setResponses(res.data);
    } catch (error) {
    }
    setLoading(false);
  };

  const fetchFeedbackDetails = async () => {
    try {
      const res = await ep1.get("/api/v2/getsinglefeedbackinternalds1", {
        params: { feedbackId, colid: global1.colid }
      });
      setFeedbackDetails(res.data);
    } catch (error) {
    }
  };

  // Get all CO/PO mappings from all questions
  const getAllCOPOMappings = () => {
    if (!feedbackDetails?.questions) return { cos: [], pos: [] };
    
    const allCOs = new Set();
    const allPOs = new Set();
    
    feedbackDetails.questions.forEach(question => {
      if (question.co) {
        question.co.split(',').forEach(co => {
          allCOs.add(co.trim());
        });
      }
      if (question.po) {
        question.po.split(',').forEach(po => {
          allPOs.add(po.trim());
        });
      }
    });
    
    return {
      cos: Array.from(allCOs).sort(),
      pos: Array.from(allPOs).sort()
    };
  };

  // Component to render individual response details
  const ResponseDetails = ({ response }) => {
    const { responses: regularResponses, coratings, poratings } = response;

    return (
      <Box sx={{ p: 2 }}>
        <Typography variant="h6" gutterBottom sx={{ color: 'primary.main', mb: 3 }}><UiText text="📝 Response Details for "/>{response.respondentname}
        </Typography>

        {/* Auto-Generated CO/PO Rating Summary */}
        {((coratings && Object.keys(coratings).length > 0) || (poratings && Object.keys(poratings).length > 0)) && (
          <Card sx={{ mb: 3, backgroundColor: '#f0f8ff', border: '2px solid #2196f3' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} mb={2} color="primary.main"><UiText text="🎯 Auto-Generated CO/PO Ratings (from question responses)"/></Typography>
              
              <Grid container spacing={2}>
                {/* CO Ratings */}
                {coratings && Object.keys(coratings).length > 0 && (
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle1" fontWeight={600} mb={1} color="primary.main"><UiText text="Course Outcome Ratings:"/></Typography>
                    {Object.entries(coratings).map(([co, rating]) => (
                      <Box key={co} display="flex" alignItems="center" gap={2} mb={1}>
                        <Localized  fields={["label"]} element={<Chip label={co} size="small" color="primary" />}/>
                        <Rating value={rating} readOnly size="small" />
                        <Typography variant="body2" fontWeight={600}>
                          {rating}/5
                        </Typography>
                      </Box>
                    ))}
                  </Grid>
                )}
                
                {/* PO Ratings */}
                {poratings && Object.keys(poratings).length > 0 && (
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle1" fontWeight={600} mb={1} color="secondary.main"><UiText text="Program Outcome Ratings:"/></Typography>
                    {Object.entries(poratings).map(([po, rating]) => (
                      <Box key={po} display="flex" alignItems="center" gap={2} mb={1}>
                        <Localized  fields={["label"]} element={<Chip label={po} size="small" color="secondary" />}/>
                        <Rating value={rating} readOnly size="small" />
                        <Typography variant="body2" fontWeight={600}>
                          {rating}/5
                        </Typography>
                      </Box>
                    ))}
                  </Grid>
                )}
              </Grid>
              
              <Typography variant="caption" color="text.secondary" mt={2} display="block"><UiText text="💡 These CO/PO ratings are automatically generated from the user's question ratings"/></Typography>
            </CardContent>
          </Card>
        )}
        
        {/* Individual Question Responses */}
        <Typography variant="h6" gutterBottom sx={{ color: 'secondary.main', mb: 2 }}><UiText text="📋 Individual Question Responses"/></Typography>
        
        {feedbackDetails?.questions?.map((question) => {
          const questionId = question._id.toString();
          const regularResponse = regularResponses?.[questionId];

          return (
            <Card key={questionId} sx={{ mb: 2, border: '1px solid #e0e0e0' }}>
              <CardContent>
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                    {question.questiontext}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                    <Localized  fields={["label"]} element={<Chip 
                      label={<UiTemplate template="Type: __ARG_0__" values={[question.questiontype]}/>}  
                      size="small" 
                      variant="outlined" 
                    />}/>
                    {question.co && question.co.split(',').map(co => (
                      <Localized key={co} fields={["label"]} element={<Chip 
                        key={co}
                        label={<UiTemplate template="CO: __ARG_0__" values={[co.trim()]}/>}  
                        size="small" 
                        color="primary" 
                        variant="outlined" 
                      />}/>
                    ))}
                    {question.po && question.po.split(',').map(po => (
                      <Localized key={po} fields={["label"]} element={<Chip 
                        key={po}
                        label={<UiTemplate template="PO: __ARG_0__" values={[po.trim()]}/>}  
                        size="small" 
                        color="secondary" 
                        variant="outlined" 
                      />}/>
                    ))}
                  </Box>
                </Box>

                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                        <TableCell><strong><UiText text="Response"/></strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      <TableRow>
                        <TableCell>
                          {question.questiontype === 'rating' ? (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Rating 
                                value={parseInt(regularResponse) || 0} 
                                readOnly 
                                size="small" 
                              />
                              <Typography variant="body2">
                                ({regularResponse || 'No response'})
                              </Typography>
                              {((question.co && question.co.trim()) || (question.po && question.po.trim())) && (
                                <Chip 
                                  label={<UiText text="Used for CO/PO"/>}  
                                  size="small" 
                                  color="success"
                                  variant="outlined"
                                />
                              )}
                            </Box>
                          ) : (
                            <Typography variant="body2">
                              {regularResponse || 'No response'}
                            </Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          );
        })}
      </Box>
    );
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Card elevation={4} sx={{ borderRadius: 3 }}>
        <CardContent sx={{ p: 0 }}>
          <Box 
            sx={{ 
              p: 3, 
              backgroundColor: 'primary.main',
              color: 'white',
              borderRadius: '12px 12px 0 0',
              display: 'flex',
              alignItems: 'center',
              gap: 2
            }}
          >
            <IconButton color="inherit" onClick={() => navigate('/feedbackinternalmanagement1')}>
              <ArrowBack />
            </IconButton>
            <Typography variant="h5" fontWeight={600}><UiText text="👥 Internal Feedback Responses"/></Typography>
          </Box>
          
          {feedbackDetails && (
            <Box sx={{ p: 3, backgroundColor: '#f8f9fa' }}>
              <Typography variant="h6" gutterBottom>
                📋 {feedbackDetails.title}
              </Typography>
              {feedbackDetails.description && (
                <Typography variant="body2" color="text.secondary">
                  {feedbackDetails.description}
                </Typography>
              )}
              
              {/* Show CO/PO Mappings */}
              <Box sx={{ mt: 2 }}>
                {(() => {
                  const { cos, pos } = getAllCOPOMappings();
                  return (
                    <Box>
                      <Typography variant="subtitle2" gutterBottom color="text.secondary"><UiText text="📊 CO/PO Outcomes tracked in this feedback:"/></Typography>
                      <Box display="flex" gap={1} flexWrap="wrap">
                        {cos.map(co => (
                          <Localized key={co} fields={["label"]} element={<Chip
                            key={co}
                            label={<UiTemplate template="CO: __ARG_0__" values={[co]}/>} 
                            color="primary"
                            size="small"
                            variant="outlined"
                          />}/>
                        ))}
                        {pos.map(po => (
                          <Localized key={po} fields={["label"]} element={<Chip
                            key={po}
                            label={<UiTemplate template="PO: __ARG_0__" values={[po]}/>} 
                            color="secondary"
                            size="small"
                            variant="outlined"
                          />}/>
                        ))}
                      </Box>
                    </Box>
                  );
                })()}
              </Box>
            </Box>
          )}
          
          <Box sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ mb: 3 }}><UiText text="📊 Responses Overview ("/>{responses.length}<UiText text=" total)"/></Typography>
            
            {responses.map((response) => (
              <Accordion key={response._id} sx={{ mb: 2 }}>
                <AccordionSummary expandIcon={<ExpandMore />}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%' }}>
                    <Typography variant="subtitle1" fontWeight={600}>
                      {response.respondentname}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {response.respondentemail}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {response.respondentregno}
                    </Typography>
                    
                    {/* Show CO/PO rating counts */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {response.coratings && Object.keys(response.coratings).length > 0 && (
                        <Localized  fields={["label"]} element={<Chip 
                          label={<UiTemplate template="__ARG_0__ CO" values={[Object.keys(response.coratings).length]}/>} 
                          size="small" 
                          color="primary"
                          variant="filled"
                        />}/>
                      )}
                      {response.poratings && Object.keys(response.poratings).length > 0 && (
                        <Localized  fields={["label"]} element={<Chip 
                          label={<UiTemplate template="__ARG_0__ PO" values={[Object.keys(response.poratings).length]}/>} 
                          size="small" 
                          color="secondary"
                          variant="filled"
                        />}/>
                      )}
                    </Box>
                    
                    <Box sx={{ ml: 'auto' }}>
                      <Localized  fields={["label"]} element={<Chip 
                        label={dayjs(response.createdAt).format("DD/MM/YYYY HH:mm")} 
                        size="small" 
                        variant="outlined" 
                      />}/>
                    </Box>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <ResponseDetails response={response} />
                </AccordionDetails>
              </Accordion>
            ))}
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
}
