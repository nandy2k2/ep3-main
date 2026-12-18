import {UiTemplate} from '../localization/Localized';
/* localized dynamic presentation */
/* localized report labels */
import {UiText} from '../localization/Localized';
/* localized dynamic props */
import Localized from '../localization/Localized';
import React, { useState, useEffect } from "react";
import {
  Container,
  Typography,
  Card,
  CardContent,
  Box,
  Button,
  TextField,
  Paper,
  Snackbar,
  Alert,
  Grid,
  Rating,
  Chip,
} from "@mui/material";
import { Star, StarBorder, Person, Email, School } from "@mui/icons-material";
import { useParams } from "react-router-dom";
import ep1 from "../api/ep1";

export default function FeedbackInternalResponse1() {
  const { feedbackId } = useParams();

  const [feedback, setFeedback] = useState(null);
  const [responses, setResponses] = useState({});
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const [userDetails, setUserDetails] = useState({
    respondentname: "",
    respondentemail: "",
    respondentregno: "",
    programcode: "",
    coursecode: "",
    year: "",
    semester: "",
  });

  useEffect(() => {
    fetchFeedback();
  }, [feedbackId]);

  const fetchFeedback = async () => {
    try {
      const res = await ep1.get("/api/v2/getsinglefeedbackinternalds1", {
        params: { feedbackId },
      });
      setFeedback(res.data);

      if (res.data) {
        setUserDetails((prev) => ({
          ...prev,
          programcode: res.data.programcode || "",
          coursecode: res.data.coursecode || "",
          year: res.data.year || "",
          semester: res.data.semester || "",
        }));
      }
    } catch (error) {
      setSnackbar({
        open: true,
        message: "Error loading feedback form",
        severity: "error",
      });
    }
  };

  const handleResponseChange = (questionId, value) => {
    setResponses({ ...responses, [questionId]: value });
  };

  const handleUserDetailsChange = (e) => {
    setUserDetails({ ...userDetails, [e.target.name]: e.target.value });
  };

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSubmit = async () => {
    if (!userDetails.respondentname.trim()) {
      setSnackbar({
        open: true,
        message: "Please enter your name",
        severity: "error",
      });
      return;
    }

    if (!userDetails.respondentemail.trim()) {
      setSnackbar({
        open: true,
        message: "Please enter your email",
        severity: "error",
      });
      return;
    }

    if (!validateEmail(userDetails.respondentemail)) {
      setSnackbar({
        open: true,
        message: "Please enter a valid email address",
        severity: "error",
      });
      return;
    }

    // Validation for required questions
    const missingRequired = feedback.questions.filter(
      (q) => q.isrequired && !responses[q._id]
    );

    if (missingRequired.length > 0) {
      setSnackbar({
        open: true,
        message: `Please answer all required questions (${missingRequired.length} missing)`,
        severity: "error",
      });
      return;
    }

    setLoading(true);
    try {
      const responseData = {
        feedbackid: feedbackId,
        ...userDetails,
        responses,
      };

      await ep1.post(`/api/v2/createfeedbackinternalresponseds1?colid=${feedback.colid}`, responseData);

      setSnackbar({
        open: true,
        message: "Thank you! Your feedback has been submitted successfully.",
        severity: "success",
      });

      // Reset form
      setUserDetails({
        respondentname: "",
        respondentemail: "",
        respondentregno: "",
        programcode: feedback.programcode || "",
        coursecode: feedback.coursecode || "",
        year: feedback.year || "",
        semester: feedback.semester || "",
      });
      setResponses({});
    } catch (error) {
      setSnackbar({
        open: true,
        message: "Error submitting feedback. Please try again.",
        severity: "error",
      });
    }
    setLoading(false);
  };

  if (!feedback)
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Card elevation={4} sx={{ borderRadius: 3, textAlign: "center", p: 4 }}>
          <Typography variant="h6"><UiText text="Loading feedback form..."/></Typography>
        </Card>
      </Container>
    );

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Card elevation={4} sx={{ borderRadius: 3 }}>
        <CardContent sx={{ p: 0 }}>
          <Box
            sx={{
              p: 4,
              backgroundColor: "primary.main",
              color: "white",
              borderRadius: "12px 12px 0 0",
              textAlign: "center",
            }}
          >
            <Typography variant="h4" fontWeight={600} gutterBottom>
              📝 {feedback.title}
            </Typography>
            {feedback.description && (
              <Typography variant="body1" sx={{ opacity: 0.9 }}>
                {feedback.description}
              </Typography>
            )}
            <Typography variant="body2" sx={{ opacity: 0.8, mt: 2 }}><UiText text="Internal Feedback Form with CO/PO Assessment"/></Typography>
          </Box>

          <Box sx={{ p: 4 }}>
            {/* User Details Section */}
            <Paper
              elevation={2}
              sx={{
                p: 3,
                mb: 4,
                borderRadius: 2,
                backgroundColor: "#fff3e0",
                border: "2px solid #ff9800",
              }}
            >
              <Typography
                variant="h6"
                fontWeight={600}
                mb={2}
                color="primary.main"
              ><UiText text="👤 Your Information (Required)"/></Typography>

              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TextField
                    label={<UiText text="Full Name"/>} 
                    name="respondentname"
                    value={userDetails.respondentname}
                    onChange={handleUserDetailsChange}
                    fullWidth
                    required
                    InputProps={{
                      startAdornment: (
                        <Person sx={{ mr: 1, color: "action.active" }} />
                      ),
                    }}
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                        backgroundColor: "white",
                      },
                    }}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    label={<UiText text="Email Address"/>} 
                    name="respondentemail"
                    type="email"
                    value={userDetails.respondentemail}
                    onChange={handleUserDetailsChange}
                    fullWidth
                    required
                    InputProps={{
                      startAdornment: (
                        <Email sx={{ mr: 1, color: "action.active" }} />
                      ),
                    }}
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                        backgroundColor: "white",
                      },
                    }}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    label={<UiText text="Registration Number"/>} 
                    name="respondentregno"
                    value={userDetails.respondentregno}
                    onChange={handleUserDetailsChange}
                    fullWidth
                    InputProps={{
                      startAdornment: (
                        <School sx={{ mr: 1, color: "action.active" }} />
                      ),
                    }}
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                        backgroundColor: "white",
                      },
                    }}
                  />
                </Grid>
              </Grid>

              {/* Academic Details */}
              <Grid container spacing={2} mt={1}>
                <Grid item xs={6} md={3}>
                  <Localized  fields={["label"]} element={<TextField
                    label={<UiText text="Program"/>} 
                    name="programcode"
                    value={userDetails.programcode}
                    onChange={handleUserDetailsChange}
                    size="small"
                    fullWidth
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                        backgroundColor: "white",
                      },
                    }}
                  />}/>
                </Grid>
                <Grid item xs={6} md={3}>
                  <Localized  fields={["label"]} element={<TextField
                    label={<UiText text="Course"/>} 
                    name="coursecode"
                    value={userDetails.coursecode}
                    onChange={handleUserDetailsChange}
                    size="small"
                    fullWidth
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                        backgroundColor: "white",
                      },
                    }}
                  />}/>
                </Grid>
                <Grid item xs={6} md={3}>
                  <TextField
                    label={<UiText text="Year"/>} 
                    name="year"
                    value={userDetails.year}
                    onChange={handleUserDetailsChange}
                    size="small"
                    fullWidth
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                        backgroundColor: "white",
                      },
                    }}
                  />
                </Grid>
                <Grid item xs={6} md={3}>
                  <Localized  fields={["label"]} element={<TextField
                    label={<UiText text="Semester"/>} 
                    name="semester"
                    value={userDetails.semester}
                    onChange={handleUserDetailsChange}
                    size="small"
                    fullWidth
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                        backgroundColor: "white",
                      },
                    }}
                  />}/>
                </Grid>
              </Grid>
            </Paper>

            {/* Questions Section */}
            <Typography
              variant="h6"
              fontWeight={600}
              mb={3}
              color="primary.main"
            ><UiText text="📋 Feedback Questions"/></Typography>

            {feedback.questions.map((question, index) => (
              <Paper
                key={question._id}
                elevation={1}
                sx={{
                  p: 3,
                  mb: 3,
                  borderRadius: 2,
                  backgroundColor: "#f8f9fa",
                  border:
                    question.isrequired && !responses[question._id]
                      ? "2px solid #ff5722"
                      : "1px solid #e0e0e0",
                }}
              >
                <Box display="flex" alignItems="center" gap={1} mb={2}>
                  <Typography variant="h6" fontWeight={600}>
                    {index + 1}. {question.questiontext}
                  </Typography>
                  {question.isrequired && (
                    <Chip
                      label={<UiText text="Required"/>} 
                      size="small"
                      color="error"
                      sx={{ fontSize: "0.7rem" }}
                    />
                  )}
                </Box>

                {/* Show CO/PO Mapping for this question */}
                <Box display="flex" gap={1} mb={2}>
                  {question.co && question.co.split(',').map(co => (
                    <Localized key={co} fields={["label"]} element={<Chip
                      key={co}
                      label={<UiTemplate template="CO: __ARG_0__" values={[co.trim()]}/>} 
                      size="small"
                      color="primary"
                    />}/>
                  ))}
                  {question.po && question.po.split(',').map(po => (
                    <Localized key={po} fields={["label"]} element={<Chip
                      key={po}
                      label={<UiTemplate template="PO: __ARG_0__" values={[po.trim()]}/>} 
                      size="small"
                      color="secondary"
                    />}/>
                  ))}
                </Box>

                {/* Note about automatic CO/PO mapping */}
                {((question.co && question.co.trim()) || (question.po && question.po.trim())) && (
                  <Box sx={{ mb: 2, p: 1, backgroundColor: '#e8f5e8', borderRadius: 1, border: '1px solid #4caf50' }}>
                    <Typography variant="caption" color="success.dark"><UiText text="💡 Your rating for this question will automatically be used for "/>{question.co && `CO: ${question.co}`}{question.co && question.po && ', '}{question.po && `PO: ${question.po}`}<UiText text=" assessment."/></Typography>
                  </Box>
                )}

                {/* Question Response */}
                {question.questiontype === "text" && (
                  <Localized  fields={["placeholder"]} element={<TextField
                    fullWidth
                    placeholder="Enter your answer..."
                    value={responses[question._id] || ""}
                    onChange={(e) =>
                      handleResponseChange(question._id, e.target.value)
                    }
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                        backgroundColor: "white",
                      },
                    }}
                  />}/>
                )}

                {question.questiontype === "textarea" && (
                  <Localized  fields={["placeholder"]} element={<TextField
                    fullWidth
                    multiline
                    rows={4}
                    placeholder="Enter your detailed answer..."
                    value={responses[question._id] || ""}
                    onChange={(e) =>
                      handleResponseChange(question._id, e.target.value)
                    }
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2,
                        backgroundColor: "white",
                      },
                    }}
                  />}/>
                )}

                {question.questiontype === "rating" && (
                  <Box>
                    <Rating
                      name={`rating-${question._id}`}
                      value={parseInt(responses[question._id]) || 0}
                      onChange={(event, newValue) => {
                        handleResponseChange(question._id, newValue);
                      }}
                      icon={<Star fontSize="inherit" />}
                      emptyIcon={<StarBorder fontSize="inherit" />}
                      size="large"
                      sx={{
                        fontSize: "2rem",
                        "& .MuiRating-icon": {
                          mx: 0.5,
                        },
                      }}
                    />
                    <Box
                      display="flex"
                      justifyContent="space-between"
                      mt={1}
                      mb={1}
                    >
                      <Typography variant="caption" color="text.secondary"><UiText text="Poor"/></Typography>
                      <Typography variant="caption" color="text.secondary"><UiText text="Excellent"/></Typography>
                    </Box>
                    {responses[question._id] && (
                      <Typography
                        variant="body2"
                        color="primary"
                        fontWeight={600}
                      ><UiText text="⭐ You rated: "/>{responses[question._id]}<UiText text=" star "/><UiText text={responses[question._id] > 1 ? "s" : ""}/>
                      </Typography>
                    )}
                  </Box>
                )}
              </Paper>
            ))}

            <Box textAlign="center" mt={4}>
              <Button
                variant="contained"
                size="large"
                onClick={handleSubmit}
                disabled={loading}
                sx={{
                  borderRadius: 3,
                  px: 6,
                  py: 2,
                  fontWeight: 600,
                  fontSize: "1.2rem",
                  minWidth: 200,
                }}
              >
                <UiText text={loading ? "Submitting..." : "Submit Feedback"}/>
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
        >
          <UiText text={snackbar.message}/>
        </Alert>
      </Snackbar>
    </Container>
  );
}
